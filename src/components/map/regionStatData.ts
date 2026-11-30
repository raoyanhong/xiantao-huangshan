import { findDivisionAt, type AdministrativeDivision } from './administrativeDivisions';
import type { BaolianAreaStats } from '@/api/hs-api';

/** 落点判定最大距离（度，约 20km），超出视为市域外 */
const MAX_DISTRICT_DISTANCE_DEG = 0.2;
/** 包联统计镇名与 WFS 区划名称不一致时的别名（保证 17 个镇都有卡片锚点） */
const TOWN_ALIAS: Record<string, string> = {
  沔城: '沔城回族镇',
  龙华山: '龙华山街道',
};

export interface MergedStat {
  key: string;
  name: string;
  town: string;
  village: string | null;
  pondCount: number | null;
  area: number | null;
}

export interface PointAnchor {
  lon: number;
  lat: number;
}

/** 单次拉取的养殖户点位，作为乡镇 / 村级卡片的锚点来源（不读本地 JSON） */
export interface ApiFarmerPoint extends PointAnchor {
  address: string;
}

function toNum(value: unknown): number | null {
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

/** 包联统计行 → 卡片展示指标：同一接口同一次返回，无需跨表拼接 */
export function toMerged(row: BaolianAreaStats): MergedStat {
  const name = (row.village || row.town || '').trim();
  return {
    key: name || `${row.town}|${row.village ?? ''}`,
    name,
    town: row.town,
    village: row.village,
    pondCount: toNum(row.pondCount),
    area: toNum(row.totalArea),
  };
}

/** 一组点的中心（均值），过滤越界坐标 */
function centerOf(points: PointAnchor[]): PointAnchor | null {
  if (!points.length) return null;
  const lon = points.reduce((sum, p) => sum + p.lon, 0) / points.length;
  const lat = points.reduce((sum, p) => sum + p.lat, 0) / points.length;
  return Number.isFinite(lon) && Number.isFinite(lat) ? { lon, lat } : null;
}

/**
 * 判定屏幕中心落点所属乡镇：
 * 1. WFS 乡镇面精确命中优先；
 * 2. WFS 不通时，用接口点位推导的乡镇质心最近邻反查。
 */
export function resolveDistrictAt(
  lon: number,
  lat: number,
  divisions: AdministrativeDivision[],
  towns: Map<string, PointAnchor>,
): string | null {
  if (!Number.isFinite(lon) || !Number.isFinite(lat) || !towns.size) return null;
  const division = findDivisionAt(divisions, lon, lat);
  if (division && towns.has(division.name)) return division.name;

  const cosLat = Math.cos((lat * Math.PI) / 180);
  let best: string | null = null;
  let bestDistance = Infinity;
  for (const [name, center] of towns) {
    const d = Math.hypot((center.lon - lon) * cosLat, center.lat - lat);
    if (d < bestDistance) {
      bestDistance = d;
      best = name;
    }
  }
  return bestDistance <= MAX_DISTRICT_DISTANCE_DEG ? best : null;
}

export function buildTownCentroids(
  townNames: string[],
  farmerPoints: ApiFarmerPoint[],
  divisions: AdministrativeDivision[],
) {
  const towns = townNames.slice().sort((a, b) => b.length - a.length);
  const byTown = new Map<string, PointAnchor[]>();
  for (const point of farmerPoints) {
    const town = towns.find(name => point.address.includes(name));
    if (!town) continue;
    const list = byTown.get(town) || [];
    list.push({ lon: point.lon, lat: point.lat });
    byTown.set(town, list);
  }
  const nextTowns = new Map<string, PointAnchor>();
  for (const [name, list] of byTown) {
    const center = centerOf(list);
    if (center) nextTowns.set(name, center);
  }
  // WFS 乡镇面中心兜底：保证 17 个乡镇都能定位，不依赖本地质心 JSON
  for (const division of divisions) {
    const name = Object.keys(TOWN_ALIAS).find(key => TOWN_ALIAS[key] === division.name) || division.name;
    if (!nextTowns.has(name)) {
      nextTowns.set(name, { lon: division.center[0], lat: division.center[1] });
    }
  }
  // 沙湖原种场无独立 WFS 面，借用沙湖镇中心并轻微偏移，避免与沙湖镇卡片重叠
  const shaHu = nextTowns.get('沙湖镇');
  if (shaHu) {
    nextTowns.set('沙湖原种场', { lon: shaHu.lon + 0.035, lat: shaHu.lat + 0.012 });
  }
  return nextTowns;
}

/** 用匹配到的养殖户点位定位村组。没有点位时沿用以镇中心为基准的分布。 */
export function buildVillageCentroids(
  rows: MergedStat[],
  farmerPoints: ApiFarmerPoint[],
  townCentroids: Map<string, PointAnchor>,
) {
  const villages = new Map<string, PointAnchor>();
  for (const [i, row] of rows.entries()) {
    const matched = farmerPoints.filter(point =>
      point.address.includes(row.town) && !!row.village && point.address.includes(row.village),
    );
    const center = centerOf(matched) ?? aroundTown(townCentroids.get(row.town), i, rows.length);
    if (center) villages.set(villageKey(row), center);
  }
  return villages;
}

export function villageKey(row: MergedStat) {
  return `${row.town}|${row.name}`;
}

/** 无点位村组的确定性铺开：以乡镇中心为原点，黄金角 + 半径递增 */
function aroundTown(center: PointAnchor | undefined, index: number, total: number): PointAnchor | null {
  if (!center) return null;
  const radius = 0.014 * Math.sqrt(index + 1) * Math.max(0.35, Math.min(1.5, total / 20));
  const angle = index * 2.399963;
  return {
    lon: center.lon + (radius * Math.cos(angle)) / Math.cos((center.lat * Math.PI) / 180),
    lat: center.lat + radius * Math.sin(angle),
  };
}

/** 相机中心最近的村组：点位级下钻的目标村 */
export function nearestVillage(
  rows: MergedStat[],
  villageCentroids: Map<string, PointAnchor>,
  lon: number,
  lat: number,
): string | null {
  if (!rows.length) return null;
  let best: string | null = null;
  let bestDistance = Infinity;
  for (const row of rows) {
    const center = villageCentroids.get(villageKey(row));
    if (!center) continue;
    const d = Math.hypot((center.lon - lon) * Math.cos((lat * Math.PI) / 180), center.lat - lat);
    if (d < bestDistance) {
      bestDistance = d;
      best = row.name;
    }
  }
  return best ?? rows[0]?.name ?? null;
}
