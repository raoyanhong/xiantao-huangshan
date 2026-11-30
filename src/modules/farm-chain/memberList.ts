/**
 * 「养殖会员列表」数据层。
 *
 * 真实数据：GET /member-applies?page=&size=&keyword=，返回 { total, page, pageSize, list }。
 * 离线兜底：设计稿演示名单（仅接口不可用 / 未启用真实接口时展示，不参与 KPI 汇总）。
 * 列表行统一映射成 FarmerRecord，详情抽屉据此按 HS-M-<id> 继续走真实销售 / 溯源接口。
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

/** 设计稿演示名单：接口不可达时仍能完整呈现列表 / 搜索 / 分页交互 */
const DEMO_ROWS: Array<Pick<FarmerRecord, 'name' | 'tel' | 'addr' | 'area' | 'cage' | 'pond'>> = [
  { name: '胡中丙', tel: '13451128310', addr: '湖北省仙桃市张沟镇羊子五垸', area: 12, cage: 120, pond: 2 },
  { name: '向晋尧', tel: '17371732259', addr: '湖北省仙桃市张沟镇新生村3组', area: 4, cage: 30, pond: 1 },
  { name: '向左', tel: '17371732259', addr: '湖北省仙桃市张沟镇新生村3组', area: 6, cage: 60, pond: 1 },
  { name: '向右', tel: '17371732259', addr: '湖北省仙桃市张沟镇新生村3组', area: 5, cage: 48, pond: 1 },
  { name: '向前看', tel: '17371732259', addr: '湖北省仙桃市张沟镇新生村3组', area: 8, cage: 80, pond: 2 },
  { name: '向上', tel: '17371732259', addr: '湖北省仙桃市张沟镇新生村3组', area: 7, cage: 70, pond: 1 },
  { name: '向鲜', tel: '17371732259', addr: '湖北省仙桃市张沟镇新生村3组', area: 9, cage: 90, pond: 2 },
  { name: '张三幅', tel: '17371732259', addr: '湖北省仙桃市张沟镇新生村3组', area: 5, cage: 55, pond: 1 },
  { name: '梁尧', tel: '17371732259', addr: '湖北省仙桃市张沟镇新生村3组', area: 6, cage: 62, pond: 1 },
  { name: '布修', tel: '17371732259', addr: '湖北省仙桃市张沟镇新生村3组', area: 4, cage: 40, pond: 1 },
  { name: '唐一笑', tel: '17371732259', addr: '湖北省仙桃市张沟镇新生村3组', area: 10, cage: 100, pond: 2 },
];

const DEMO_MEMBERS: FarmerRecord[] = DEMO_ROWS.map((row, i) => ({
  ...row,
  id: `DEMO-M-${i + 1}`,
  no: `DEMO-M-${i + 1}`,
  town: '张沟镇',
  type: '网箱养殖',
  sale: 0,
  lon: 0,
  lat: 0,
  source: 'prototype-demo',
}));

export interface MemberPage {
  rows: FarmerRecord[];
  total: number;
  source: 'api' | 'demo';
}

/** 拉取一页会员；真实接口失败时自动回退演示名单，保证面板不空白 */
export async function fetchMemberPage(page: number, keyword: string): Promise<MemberPage> {
  const kw = keyword.trim();
  if (HS_API_ENABLED) {
    try {
      const res = await getMemberApplies({ page, size: MEMBER_PAGE_SIZE, keyword: kw || undefined });
      return {
        rows: (res.list || []).map(memberToFarmer),
        total: Number(res.total) || 0,
        source: 'api',
      };
    } catch {
      // 落到演示名单
    }
  }
  const matched = DEMO_MEMBERS.filter(
    m => !kw || m.name.includes(kw) || m.tel.includes(kw) || m.addr.includes(kw),
  );
  return {
    rows: matched.slice((page - 1) * MEMBER_PAGE_SIZE, page * MEMBER_PAGE_SIZE),
    total: matched.length,
    source: 'demo',
  };
}
