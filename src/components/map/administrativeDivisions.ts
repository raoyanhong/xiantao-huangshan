/** 乡镇街道行政区划（与 cockpit 使用同一省「一张图」WFS 接口，地址见 config.js map.wfsUrl）。 */
export interface AdministrativeDivision {
  code: string;
  name: string;
  center: [number, number];
  /** [西, 南, 东, 北] */
  bbox: [number, number, number, number];
  /** Polygon / MultiPolygon，依次为各面、各环、各顶点。 */
  polygons: number[][][][];
}

/** 标签文案：只显示乡镇名称 */
export function divisionLabelText(division: Pick<AdministrativeDivision, 'name'>) {
  return division.name;
}

export function buildTownshipUrl(authenticatedUrl: string) {
  const url = new URL(authenticatedUrl);
  const filter =
    '<ogc:Filter xmlns:ogc="http://www.opengis.net/ogc"><ogc:PropertyIsLike wildCard="*" singleChar="?" escapeChar="!"><ogc:PropertyName>PolitCode</ogc:PropertyName><ogc:Literal>*429004*</ogc:Literal></ogc:PropertyIsLike></ogc:Filter>';
  for (const [key, value] of Object.entries({
    service: 'WFS',
    typeName: 'XZQH_YJ_A',
    request: 'GetFeature',
    maxFeatures: '1000',
    version: '1.1.0',
    filter,
    outputFormat: 'geojson',
  })) {
    url.searchParams.set(key, value);
  }
  return url.toString();
}

function record(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object';
}

function normalizePolygons(value: unknown): number[][][][] | null {
  if (!Array.isArray(value) || !value.length) return null;
  const points: number[][] = [];
  for (const polygon of value) {
    if (!Array.isArray(polygon) || !polygon.length) return null;
    for (const ring of polygon) {
      if (!Array.isArray(ring) || ring.length < 4) return null;
      for (const point of ring) {
        if (!Array.isArray(point) || point.length < 2 || !Number.isFinite(point[0]) || !Number.isFinite(point[1])) return null;
        points.push(point as number[]);
      }
      const first = ring[0] as number[];
      const last = ring[ring.length - 1] as number[];
      if (first[0] !== last[0] || first[1] !== last[1]) return null;
    }
  }
  const within = (point: number[], swap: boolean) => Math.abs(point[swap ? 1 : 0]!) <= 180 && Math.abs(point[swap ? 0 : 1]!) <= 90;
  const longitudeFirst = points.every(point => within(point, false));
  // 此 WFS 1.1.0 的实际响应为纬度在前（如 [30.2983, 113.0322]）。
  const swap = !longitudeFirst && points.every(point => within(point, true));
  if (!longitudeFirst && !swap) return null;
  return (value as number[][][][]).map(polygon =>
    polygon.map(ring => ring.map(point => (swap ? [point[1]!, point[0]!, ...point.slice(2)] : [...point]))),
  );
}

function boundsOf(polygons: number[][][][]) {
  let west = Infinity;
  let south = Infinity;
  let east = -Infinity;
  let north = -Infinity;
  for (const polygon of polygons) {
    for (const [lon, lat] of polygon[0] ?? []) {
      west = Math.min(west, lon!);
      east = Math.max(east, lon!);
      south = Math.min(south, lat!);
      north = Math.max(north, lat!);
    }
  }
  return { west, south, east, north };
}

export function parseAdministrativeDivisions(data: unknown): AdministrativeDivision[] {
  if (!record(data) || data.type !== 'FeatureCollection' || !Array.isArray(data.features)) {
    throw new Error('区划服务未返回有效 GeoJSON');
  }
  const divisions: AdministrativeDivision[] = [];
  for (const feature of data.features) {
    if (!record(feature) || !record(feature.properties) || !record(feature.geometry)) continue;
    const { Name, PolitCode } = feature.properties;
    if (typeof Name !== 'string' || !Name.trim() || (typeof PolitCode !== 'string' && typeof PolitCode !== 'number')) continue;
    const code = String(PolitCode).trim();
    if (!code.includes('429004')) continue;
    const { type, coordinates } = feature.geometry;
    const polygons = normalizePolygons(type === 'Polygon' ? [coordinates] : type === 'MultiPolygon' ? coordinates : null);
    if (!polygons) continue;
    const b = boundsOf(polygons);
    if (!Number.isFinite(b.west)) continue;
    divisions.push({
      code,
      name: Name.trim(),
      center: [(b.west + b.east) / 2, (b.south + b.north) / 2],
      bbox: [b.west, b.south, b.east, b.north],
      polygons,
    });
  }
  if (data.features.length && !divisions.length) throw new Error('区划数据缺少有效名称、编码或边界');
  return divisions;
}

/** 射线法判断点是否在环内 */
function inRing(lon: number, lat: number, ring: number[][]) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i]!;
    const [xj, yj] = ring[j]!;
    if (yi! > lat !== yj! > lat && lon < ((xj! - xi!) * (lat - yi!)) / (yj! - yi!) + xi!) inside = !inside;
  }
  return inside;
}

export function divisionContains(division: AdministrativeDivision, lon: number, lat: number) {
  for (const rings of division.polygons) {
    if (!rings[0] || !inRing(lon, lat, rings[0])) continue;
    if (rings.slice(1).some(ring => inRing(lon, lat, ring))) continue;
    return true;
  }
  return false;
}

export function findDivisionAt(divisions: AdministrativeDivision[], lon: number, lat: number) {
  return divisions.find(division => divisionContains(division, lon, lat));
}

/** 市域外轮廓：外环 + 内环（暂不需要内环，保留结构以便与遮罩共用） */
export interface BoundaryArea {
  outer: number[][];
  inner: number[][][];
}

const ringKey = (point: number[]) => `${point[0]!.toFixed(6)},${point[1]!.toFixed(6)}`;

/**
 * 用 WFS 乡镇面合并出市域外轮廓：相邻乡镇的共享边成对抵消，剩余边首尾串联成闭合环。
 * 这样白线与市域遮罩直接来自乡镇面本身，和乡镇轮廓天然重合，不会出现两条线错位。
 */
export function unionDivisionOutlines(divisions: AdministrativeDivision[]): BoundaryArea[] {
  const edges = new Map<string, { a: number[]; b: number[] }>();
  for (const division of divisions) {
    for (const rings of division.polygons) {
      const outer = rings[0];
      if (!outer || outer.length < 4) continue;
      for (let i = 0; i < outer.length - 1; i++) {
        const a = outer[i]!;
        const b = outer[i + 1]!;
        const ka = ringKey(a);
        const kb = ringKey(b);
        if (ka === kb) continue;
        const forward = `${ka}>${kb}`;
        // 共享边无论方向如何都互相抵消，只留下市域外缘
        if (edges.delete(`${kb}>${ka}`) || edges.delete(forward)) continue;
        edges.set(forward, { a, b });
      }
    }
  }

  const byStart = new Map<string, string[]>();
  for (const [key, edge] of edges) {
    const start = ringKey(edge.a);
    const list = byStart.get(start);
    if (list) list.push(key);
    else byStart.set(start, [key]);
  }

  const used = new Set<string>();
  const areas: BoundaryArea[] = [];
  for (const [startKey, keys] of byStart) {
    for (const firstKey of keys) {
      if (used.has(firstKey)) continue;
      const ring: number[][] = [];
      let currentKey: string | undefined = firstKey;
      let guard = 0;
      while (currentKey && !used.has(currentKey) && guard++ < 200000) {
        used.add(currentKey);
        const edge: { a: number[]; b: number[] } | undefined = edges.get(currentKey);
        if (!edge) break;
        ring.push(edge.a);
        if (ringKey(edge.b) === startKey) {
          ring.push(edge.b);
          break;
        }
        currentKey = (byStart.get(ringKey(edge.b)) ?? []).find(key => !used.has(key));
      }
      if (ring.length >= 4 && ringKey(ring[0]!) === ringKey(ring[ring.length - 1]!)) {
        areas.push({ outer: ring, inner: [] });
      }
    }
  }
  return areas;
}
