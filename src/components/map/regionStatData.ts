import { findDivisionAt, type AdministrativeDivision } from './administrativeDivisions';
import type { BaolianAreaStats } from '@/api/hs-api';

/** 落点判定最大距离（度，约 20km），超出视为市域外 */
const MAX_DISTRICT_DISTANCE_DEG = 0.2;
/** 包联统计镇名与 WFS 区划名称不一致时的别名。 */
const TOWN_ALIAS: Record<string, string> = {
  沔城: '沔城回族镇',
  龙华山: '龙华山街道',
  沙湖原种场: '仙桃市国营沙湖原种场',
};

export interface MergedStat {
  key: string;
  name: string;
  town: string;
  village: string | null;
  farmerCount: number | null;
  pondCount: number | null;
  area: number | null;
}

export interface PointAnchor {
  lon: number;
  lat: number;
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
    farmerCount: toNum(row.farmerCount),
    pondCount: toNum(row.pondCount),
    area: toNum(row.totalArea),
  };
}

/**
 * 判定屏幕中心落点所属乡镇：
 * 1. WFS 乡镇面精确命中优先；
 * 2. 未命中区划面时，按已有区划中心最近邻反查。
 */
export function resolveDistrictAt(
  lon: number,
  lat: number,
  divisions: AdministrativeDivision[],
  towns: Map<string, PointAnchor>,
): string | null {
  if (!Number.isFinite(lon) || !Number.isFinite(lat) || !towns.size) return null;
  const division = findDivisionAt(divisions, lon, lat);
  if (division) return towns.has(division.name) ? division.name : statTownName(division);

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

export function statTownName(division: AdministrativeDivision) {
  return Object.keys(TOWN_ALIAS).find(key => TOWN_ALIAS[key] === division.name) ?? division.name;
}

function divisionCenter(division: AdministrativeDivision): PointAnchor {
  const [lon, lat] = division.center;
  return { lon, lat };
}

/** 乡镇和村组统计卡片统一复用区划边界的外接矩形中心。 */
export function buildTownCentroids(townNames: string[], divisions: AdministrativeDivision[]) {
  const names = new Set(townNames);
  const towns = new Map<string, PointAnchor>();
  for (const division of divisions) {
    for (const name of new Set([division.name, statTownName(division)])) {
      if (names.has(name)) towns.set(name, divisionCenter(division));
    }
  }
  return towns;
}

export function buildVillageCentroids(rows: MergedStat[], divisions: AdministrativeDivision[]) {
  const byName = new Map(divisions.map(division => [division.name, division]));
  const villagesByShortName = new Map<string, AdministrativeDivision | null>();
  // 统计名有时省略末尾的“村”，仅在同镇唯一时匹配这一简称。
  for (const division of divisions) {
    if (!division.name.endsWith('村')) continue;
    const shortName = division.name.slice(0, -1);
    villagesByShortName.set(shortName, villagesByShortName.has(shortName) ? null : division);
  }
  const villages = new Map<string, PointAnchor>();
  for (const row of rows) {
    const division = row.village && (byName.get(row.name) ?? villagesByShortName.get(row.name));
    if (division) villages.set(villageKey(row), divisionCenter(division));
  }
  return villages;
}

export function villageKey(row: MergedStat) {
  return `${row.town}|${row.name}`;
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
  return best;
}
