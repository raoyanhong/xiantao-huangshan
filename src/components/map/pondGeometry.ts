import type { HsPondLocation, PondGeometry } from '@/api/hs-api';
import type { PondPolygon } from '@/modules/farm-chain/types';

/** GeoJSON 外环与内环统一校验并闭合，兼容接口返回的 JSON 字符串。 */
export function pondPolygonsOf(geometry: HsPondLocation['geometry']): PondPolygon[] {
  let parsed: PondGeometry | null | undefined;
  try {
    parsed = typeof geometry === 'string' ? JSON.parse(geometry) as PondGeometry : geometry;
  } catch {
    return [];
  }
  if (!Array.isArray(parsed?.coordinates)) return [];
  const polygons = parsed.type === 'MultiPolygon' ? parsed.coordinates : [parsed.coordinates];
  const result: PondPolygon[] = [];
  for (const polygon of polygons) {
    if (!Array.isArray(polygon)) continue;
    const [outer, ...holes] = polygon.map(pondRingOf);
    if (outer) result.push([outer, ...holes.filter(ring => ring !== null)]);
  }
  return result;
}

function pondRingOf(ring: unknown): number[][] | null {
  if (!Array.isArray(ring)) return null;
  const points: number[][] = [];
  for (const pair of ring) {
    if (!Array.isArray(pair) || pair.length < 2) continue;
    const [x, y] = pair;
    if ([x, y].some(value => typeof value !== 'number' && (typeof value !== 'string' || !value.trim()))) continue;
    const lon = Number(x);
    const lat = Number(y);
    if (!(Math.abs(lon) <= 180 && Math.abs(lat) <= 90)) continue;
    const last = points.at(-1);
    if (last?.[0] !== lon || last[1] !== lat) points.push([lon, lat]);
  }
  if (points.length < 3) return null;
  const [lon, lat] = points[0];
  const last = points[points.length - 1];
  if (last[0] !== lon || last[1] !== lat) points.push([lon, lat]);
  return pondRingCentroid(points) ? points : null;
}

/** 以首个顶点为原点计算有向面积和质心，避免小塘口的坐标精度损失。 */
export function pondRingCentroid(ring: number[][]) {
  const [originLon, originLat] = ring[0];
  let area2 = 0;
  let lon = 0;
  let lat = 0;
  for (let i = 1; i < ring.length; i++) {
    const [aLon, aLat] = ring[i - 1];
    const [bLon, bLat] = ring[i];
    const cross = (aLon - originLon) * (bLat - originLat) - (bLon - originLon) * (aLat - originLat);
    area2 += cross;
    lon += (aLon + bLon - 2 * originLon) * cross;
    lat += (aLat + bLat - 2 * originLat) * cross;
  }
  if (!area2) return null;
  return { lon: originLon + lon / (3 * area2), lat: originLat + lat / (3 * area2), area: Math.abs(area2) };
}
