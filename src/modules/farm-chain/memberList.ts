/**
 * 「养殖会员列表」数据层。
 *
 * 唯一数据源：GET /member-applies?page=&size=&keyword=&district=，返回 { total, page, pageSize, list }。
 * 接口失败直接抛错，由面板展示错误态，不再回退演示名单。
 * 列表行统一映射成 FarmerRecord，详情抽屉据此按 HS-M-<id> 走真实详情 / 塘口 / 销售 / 溯源接口。
 */
import { HS_API_ENABLED, getMemberApplies, type HsMemberApply } from '@/api/hs-api';
import { memberPhotoList } from './memberPhotos';
import type { FarmerRecord } from './types';

/** 与右侧面板高度匹配：一屏约 10 张会员卡 */
export const MEMBER_PAGE_SIZE = 10;

/** /member-applies 行 → 地图户档口径；坐标缺失时保留 0，由地图侧自行判断是否定位 */
export function memberToFarmer(m: HsMemberApply): FarmerRecord {
  const lon = Number(m.longitude);
  const lat = Number(m.latitude);
  return {
    id: `HS-M-${m.id}`,
    name: m.name || '—',
    town: m.district || '',
    addr: m.address || m.orientation || '暂无地址',
    type: m.categoryName || '养殖户',
    pond: Number(m.oriNumber) || 0,
    area: Number(m.area) || 0,
    cage: Number(m.number) || 0,
    sale: 0,
    tel: m.contactPhone || '',
    no: `HS-M-${m.id}`,
    lon: Number.isFinite(lon) ? lon : 0,
    lat: Number.isFinite(lat) ? lat : 0,
    memberId: m.id,
    certPhoto: memberPhotoList(m.certPic)[0],
    photos: memberPhotoList(m.pics),
    source: 'xthsyzt:member-applies',
  };
}

export interface MemberPage {
  rows: FarmerRecord[];
  total: number;
}

/** WFS 区划名 → member-applies 的 district 名（别名镇） */
const DISTRICT_ALIAS: Record<string, string> = {
  沔城回族镇: '沔城',
  龙华山街道: '龙华山',
};

function districtParam(district?: string): string | undefined {
  const name = (district || '').trim();
  if (!name || name === '全市') return undefined;
  return DISTRICT_ALIAS[name] || name;
}

/** 拉取一页会员；失败直接抛错，不做演示数据兜底 */
export async function fetchMemberPage(
  page: number,
  keyword: string,
  district?: string,
): Promise<MemberPage> {
  if (!HS_API_ENABLED) return { rows: [], total: 0 };
  const res = await getMemberApplies({
    page,
    size: MEMBER_PAGE_SIZE,
    keyword: keyword.trim() || undefined,
    district: districtParam(district),
  });
  return {
    rows: (res.list || []).map(memberToFarmer),
    total: Number(res.total) || 0,
  };
}
