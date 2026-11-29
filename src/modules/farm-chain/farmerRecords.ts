import type { FarmerRecord } from './types';

/**
 * 养殖户户档字段。
 *
 * 点位与户名沿用项目 `public/data/xiantao-poi.geojson`（不替换现有点位）；
 * 项目没有逐户面积/网箱/电话台账，户档字段按原型 farmerList 同结构补齐，
 * 统一标注 `source: 'prototype-demo'`，仅用于档案展示，不参与 KPI 汇总。
 */
type FarmerArchive = Omit<FarmerRecord, 'id' | 'name' | 'lon' | 'lat'>;

const ARCHIVES: Record<string, FarmerArchive> = {
  'POI-004': {
    town: '三伏潭镇',
    addr: '仙桃市三伏潭镇许坝村',
    type: '网箱养殖',
    pond: 2,
    area: 19,
    cage: 480,
    sale: 400,
    tel: '15807201133',
    no: 'XT-YH-2026-007',
    source: 'prototype-demo',
  },
  'POI-005': {
    town: '杨林尾镇',
    addr: '仙桃市杨林尾镇兴隆村',
    type: '网箱养殖',
    pond: 4,
    area: 31,
    cage: 760,
    sale: 600,
    tel: '13707203399',
    no: 'XT-YH-2026-004',
    source: 'prototype-demo',
  },
  'POI-006': {
    town: '郭河镇',
    addr: '仙桃市郭河镇建华村',
    type: '网箱养殖',
    pond: 3,
    area: 26,
    cage: 620,
    sale: 540,
    tel: '13807201166',
    no: 'XT-YH-2026-002',
    source: 'prototype-demo',
  },
  'POI-007': {
    town: '杨林尾镇',
    addr: '仙桃市杨林尾镇兴隆村',
    type: '网箱养殖',
    pond: 4,
    area: 31,
    cage: 760,
    sale: 600,
    tel: '13707203399',
    no: 'XT-YH-2026-012',
    source: 'prototype-demo',
  },
};

export function farmerRecordOf(
  poiId: string,
  name: string,
  lon: number,
  lat: number,
): FarmerRecord | null {
  const archive = ARCHIVES[poiId];
  if (!archive) return null;
  return { id: poiId, name, lon, lat, ...archive };
}
