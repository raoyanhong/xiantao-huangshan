/**
 * 黄鳝一张图（xthsyzt）只读接口客户端。
 *
 * 与 src/api/request.ts 的 mock 出口相互独立：
 * - 基址取 env.hsApiBaseUrl（config.js 可切公网 / 内网），统一前缀 /apihs/v1 已包含在基址内；
 * - 每个请求都带独立超时，失败抛 HsApiError，调用方据此回退 mock；
 * - 完整覆盖 api.md：health / demo / members / ponds / member-applies；
 * - 仅把与系统模块相关的数据落到面板，health、demo 保留为运维与联调接口。
 */
import { env } from '@/config/env';

const TIMEOUT = 8_000;

export class HsApiError extends Error {
  readonly status?: number;
  readonly url: string;

  constructor(message: string, url: string, status?: number) {
    super(message);
    this.name = 'HsApiError';
    this.url = url;
    this.status = status;
  }
}

/** 接口是否启用：由 config.js 的 useHsApi 控制 */
export const HS_API_ENABLED = env.useHsApi;

export type HsQueryValue = string | number | boolean | undefined | null;
export interface HsQuery {
  [key: string]: HsQueryValue;
}

function endpoint(path: string): string {
  const base = env.hsApiBaseUrl.replace(/\/+$/, '');
  return `${base}${path.startsWith('/') ? path : `/${path}`}`;
}

function buildQuery(query?: HsQuery): string {
  if (!query) return '';
  const params = new URLSearchParams();
  Object.entries(query).forEach(([key, value]) => {
    if (value === undefined || value === null || value === '') return;
    params.set(key, typeof value === 'boolean' ? String(value) : String(value));
  });
  const text = params.toString();
  return text ? `?${text}` : '';
}

export async function hsGet<T>(path: string, query?: HsQuery): Promise<T> {
  const url = endpoint(`${path}${buildQuery(query)}`);
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), TIMEOUT);
  try {
    const response = await fetch(url, {
      method: 'GET',
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });
    if (!response.ok) throw new HsApiError(`HTTP ${response.status}`, url, response.status);
    return (await response.json()) as T;
  } catch (error) {
    if (error instanceof HsApiError) throw error;
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw new HsApiError('接口超时', url);
    }
    throw new HsApiError('网络异常', url);
  } finally {
    window.clearTimeout(timer);
  }
}

/* ------------------------------------------------------------------ */
/* 契约类型（严格对应 api.md 字段，Number 兼容 JSON number / string）    */
/* ------------------------------------------------------------------ */

export interface PageResult<T> {
  total: number;
  page: number;
  pageSize: number;
  list: T[];
}

export interface DemoItem {
  id: number;
  name: string;
  description: string;
}

export interface HsHealth {
  status: string;
  service: string;
}

export interface HsMember {
  id: number;
  userId: number;
  certPic?: string | null;
  name: string;
  shortName?: string | null;
  orientation?: string | null;
  longitude?: string | null;
  latitude?: string | null;
  address?: string | null;
  town?: string | null;
  area: number;
  cageNumber: number;
  pics?: string | null;
  contactPerson?: string | null;
  contactIden?: string | null;
  contactPhone?: string | null;
  intro?: string | null;
  createTime?: string | null;
  updateTime?: string | null;
  isDel: number;
  categoryId: number;
  categoryName: string;
  businessScope?: string | null;
  location?: string | null;
  pondNumber: number;
}

export interface MemberOverviewStats {
  memberCount: number;
  townCount: number;
  totalArea: number;
  totalCageNumber: number;
  totalPondNumber: number;
  avgArea: number;
  avgCageNumber: number;
}

export interface MemberGroupStats {
  groupKey: string;
  groupName: string;
  memberCount: number;
  totalArea: number;
  totalCageNumber: number;
  totalPondNumber: number;
}

export interface MemberCategoryOption {
  categoryId: number;
  categoryName: string;
  memberCount: number;
}

export interface MemberMapPoint {
  id: number;
  name: string;
  town: string;
  address: string;
  categoryName: string;
  area: number;
  cageNumber: number;
  pondNumber: number;
  contactPhone: string;
  longitude: string;
  latitude: string;
}

export interface ElPond {
  id: number;
  height: number;
  area: number;
  userId: number;
  isDel: number;
  createTime?: string | null;
  updateTime?: string | null;
  number: string;
  isFish: number;
  memberId: number;
  orientation?: string | null;
  longitude?: string | null;
  latitude?: string | null;
  pondLocationId: number;
}

export interface PondOverviewStats {
  pondCount: number;
  withFishCount: number;
  withoutFishCount: number;
  locatedCount: number;
  totalArea: number;
  avgArea: number;
  avgHeight: number;
  memberCount: number;
}

export interface PondGroupStats {
  groupKey: string;
  groupName: string;
  pondCount: number;
  withFishCount: number;
  totalArea: number;
  avgArea: number;
}

/** GeoJSON Polygon / MultiPolygon（部分接口以字符串返回） */
export interface PondGeometry {
  type?: string;
  coordinates?: unknown;
}

export interface HsPondLocation {
  id: number;
  number?: string | null;
  memberId?: number | null;
  orientation?: string | null;
  geometry?: PondGeometry | string | null;
  longitude?: string | null;
  latitude?: string | null;
  province?: string | null;
  city?: string | null;
  district?: string | null;
  communityName?: string | null;
  isDel?: number;
  createTime?: string | null;
  updateTime?: string | null;
}

/** /pond-locations/map：仅返回有经纬度的塘口，字段较列表精简 */
export interface PondLocationMapPoint {
  id: number;
  number?: string | null;
  memberId?: number | null;
  district?: string | null;
  communityName?: string | null;
  area?: number | null;
  orientation?: string | null;
  longitude?: string | null;
  latitude?: string | null;
  geometry?: PondGeometry | string | null;
}

/** 会员申请全字段：与 api.md 的 66 个 camelCase 字段一致 */
export interface HsMemberApply {
  id: number;
  userId: number;
  categoryId: number;
  categoryName: string;
  certPic?: string | null;
  name: string;
  shortName?: string | null;
  orientation?: string | null;
  longitude?: string | null;
  latitude?: string | null;
  address?: string | null;
  area: number;
  /** 网箱数量（库列 "number"） */
  number: number;
  pics?: string | null;
  contactPerson?: string | null;
  contactIden?: string | null;
  contactPhone?: string | null;
  denialReason?: string | null;
  auditorId?: number | null;
  /** 1 待审 / 2 通过 / 3 拒绝 */
  auditStatus: number;
  auditTime?: string | null;
  intro?: string | null;
  applyTime?: string | null;
  createTime?: string | null;
  updateTime?: string | null;
  isDel: number;
  businessScope?: string | null;
  location?: string | null;
  oriNumber: number;
  cultureAuth?: string | null;
  merchantId?: number | null;
  staySale?: number | null;
  serialNumber?: string | null;
  idCard?: string | null;
  certPic2?: string | null;
  plate?: string | null;
  vehicleType?: string | null;
  brandModel?: string | null;
  carColor?: string | null;
  lengthMm?: number | null;
  widthMm?: number | null;
  heightMm?: number | null;
  weight?: number | null;
  approve?: number | null;
  carOwner?: string | null;
  drivePic1?: string | null;
  drivePic2?: string | null;
  driveName?: string | null;
  driveNo?: string | null;
  driveEndDate?: string | null;
  relation?: string | null;
  abutCount?: number | null;
  activeTime?: string | null;
  realName?: string | null;
  score?: number | null;
  cardNo?: string | null;
  startDate?: string | null;
  endDate?: string | null;
  cardPic?: string | null;
  province?: string | null;
  provinceId?: number | null;
  city?: string | null;
  cityId?: number | null;
  district?: string | null;
  districtId?: number | null;
  leaderLevel?: string | null;
}

export interface MemberApplyMapPoint {
  id: number;
  name: string;
  shortName: string;
  categoryName: string;
  address: string;
  orientation: string;
  contactPhone: string;
  auditStatus: number;
  area: number;
  cageNumber: number;
  oriNumber: number;
  longitude: string;
  latitude: string;
}

export interface MemberApplyOverviewStats {
  applyCount: number;
  pendingCount: number;
  approvedCount: number;
  rejectedCount: number;
  locatedCount: number;
  totalArea: number;
  totalCageNumber: number;
  totalOriNumber: number;
  categoryCount: number;
}

/** 区划统计行公共字段：member-applies / pond-locations 的 by-area · by-community · drill-down 共用 */
export interface AreaStatsBase {
  areaLevel: 'district' | 'community';
  areaCode: string;
  areaName: string;
  districtId?: string | null;
  district?: string | null;
  communityCode?: string | null;
  communityName?: string | null;
  unassigned?: boolean;
  canDrillDown?: boolean;
  nextLevel?: 'community' | null;
}

/** 养殖户按区划统计：不传 district 为区镇级，传 district 为社区级 */
export interface MemberApplyAreaStats extends AreaStatsBase {
  memberCount: number;
  locatedCount: number;
  totalArea: number;
  totalCageNumber: number;
  totalPondNumber: number;
}

/** 塘口按区划统计：不传 district 为区镇级，传 district 为社区级 */
export interface PondLocationAreaStats extends AreaStatsBase {
  locationCount: number;
  locatedCount: number;
  memberCount: number;
}

/** 塘口整体概况：/pond-locations/stats/overview */
export interface PondLocationOverviewStats {
  locationCount: number;
  locatedCount: number;
  memberCount: number;
  districtCount?: number;
}

/* ------------------------------------------------------------------ */
/* 健康检查 / 演示                                                      */
/* ------------------------------------------------------------------ */

export function getHsHealth(): Promise<HsHealth> {
  return hsGet<HsHealth>('/health');
}

export function getDemoItems(): Promise<DemoItem[]> {
  return hsGet<DemoItem[]>('/demo-items');
}

export function getDemoItem(id: number): Promise<DemoItem | null> {
  return hsGet<DemoItem | null>(`/demo-items/${encodeURIComponent(String(id))}`);
}

/* ------------------------------------------------------------------ */
/* 会员 / 养殖户：hs_member                                             */
/* ------------------------------------------------------------------ */

export function getMembers(query?: HsQuery): Promise<PageResult<HsMember>> {
  return hsGet<PageResult<HsMember>>('/members', query);
}

export function getMember(id: number): Promise<HsMember> {
  return hsGet<HsMember>(`/members/${encodeURIComponent(String(id))}`);
}

/** 会员地图打点：仅返回有经纬度的会员 */
export function getMemberMapPoints(query?: HsQuery): Promise<MemberMapPoint[]> {
  return hsGet<MemberMapPoint[]>('/members/map', query);
}

export function getMemberCategories(): Promise<MemberCategoryOption[]> {
  return hsGet<MemberCategoryOption[]>('/members/categories');
}

export function getMemberTowns(): Promise<string[]> {
  return hsGet<string[]>('/members/towns');
}

/** 会员整体概况：产业规模 / 养殖 KPI 的主数据源 */
export function getMemberOverview(query?: HsQuery): Promise<MemberOverviewStats> {
  return hsGet<MemberOverviewStats>('/members/stats/overview', query);
}

export function getMemberStatsByCategory(query?: HsQuery): Promise<MemberGroupStats[]> {
  return hsGet<MemberGroupStats[]>('/members/stats/by-category', query);
}

/** 会员按镇街统计：村组排行在真实接口下退化为镇街排行 */
export function getMemberStatsByTown(query?: HsQuery): Promise<MemberGroupStats[]> {
  return hsGet<MemberGroupStats[]>('/members/stats/by-town', query);
}

/* ------------------------------------------------------------------ */
/* 塘口 / 池塘：el_pond                                                 */
/* ------------------------------------------------------------------ */

export function getPonds(query?: HsQuery): Promise<PageResult<ElPond>> {
  return hsGet<PageResult<ElPond>>('/ponds', query);
}

export function getPond(id: number): Promise<ElPond> {
  return hsGet<ElPond>(`/ponds/${encodeURIComponent(String(id))}`);
}

export function getPondMemberIds(): Promise<number[]> {
  return hsGet<number[]>('/ponds/member-ids');
}

/** el_pond 整体概况（池塘 / 网箱明细口径，非「塘口总数」KPI） */
export function getPondOverview(query?: HsQuery): Promise<PondOverviewStats> {
  return hsGet<PondOverviewStats>('/ponds/stats/overview', query);
}

export function getPondStatsByMember(query?: HsQuery): Promise<PondGroupStats[]> {
  return hsGet<PondGroupStats[]>('/ponds/stats/by-member', query);
}

export function getPondStatsByFish(query?: HsQuery): Promise<PondGroupStats[]> {
  return hsGet<PondGroupStats[]>('/ponds/stats/by-fish', query);
}

/* ------------------------------------------------------------------ */
/* 塘口位置：hs_pond_location（与「塘口总数」KPI 同口径）               */
/* ------------------------------------------------------------------ */

/** 塘口位置分页：与 /farm-breeding/stats 的 pondCount 同表同口径 */
export function getPondLocations(query?: HsQuery): Promise<PageResult<HsPondLocation>> {
  return hsGet<PageResult<HsPondLocation>>('/pond-locations', query);
}

/** 塘口地图打点：直接取全量有坐标塘口，不再分页拉列表 */
export function getPondLocationMapPoints(query?: HsQuery): Promise<PondLocationMapPoint[]> {
  return hsGet<PondLocationMapPoint[]>('/pond-locations/map', query);
}

/**
 * 养殖户名下塘口清单：按申请登记 id（hs_member_apply.id）查 /pond-locations，分页拉全量。
 * 地图会员 id 即 hs_member_apply.id，可直接作为 memberId 使用。
 */
export async function getPondLocationsByMember(
  applyId: number,
): Promise<{ total: number; list: HsPondLocation[] }> {
  const pageSize = 200;
  const list: HsPondLocation[] = [];
  let total = 0;
  // 单页上限 200，最多 10 页（2000 条）兜底
  for (let page = 1; page <= 10; page += 1) {
    const res = await getPondLocations({ memberId: applyId, page, pageSize });
    const rows = res.list || [];
    total = Math.max(total, Number(res.total) || 0);
    list.push(...rows);
    if (!rows.length || list.length >= total) break;
  }
  return { total, list };
}

/* ------------------------------------------------------------------ */
/* 会员申请：hs_member_apply                                            */
/* ------------------------------------------------------------------ */

export function getMemberApplies(query?: HsQuery): Promise<PageResult<HsMemberApply>> {
  return hsGet<PageResult<HsMemberApply>>('/member-applies', query);
}

/**
 * 拉取申请登记表全量记录（pageSize 上限 200，按 total 翻页）。
 * 用于前端按镇街聚合，避免只统计第一页。
 */
export async function getAllMemberApplies(): Promise<HsMemberApply[]> {
  const PAGE_SIZE = 200;
  const first = await getMemberApplies({ page: 1, size: PAGE_SIZE });
  const total = Number(first.total) || 0;
  const pageCount = Math.ceil(total / PAGE_SIZE);
  if (pageCount <= 1) return first.list || [];

  const rest = await Promise.all(
    Array.from({ length: pageCount - 1 }, (_, i) =>
      getMemberApplies({ page: i + 2, size: PAGE_SIZE }),
    ),
  );
  return [first, ...rest].flatMap(res => res.list || []);
}

export function getMemberApply(id: number): Promise<HsMemberApply> {
  return hsGet<HsMemberApply>(`/member-applies/${encodeURIComponent(String(id))}`);
}

/** 会员申请地图打点：仅返回有经纬度的申请 */
export function getMemberApplyMapPoints(query?: HsQuery): Promise<MemberApplyMapPoint[]> {
  return hsGet<MemberApplyMapPoint[]>('/member-applies/map', query);
}

export function getMemberApplyCategories(): Promise<MemberCategoryOption[]> {
  return hsGet<MemberCategoryOption[]>('/member-applies/categories');
}

/** 养殖户区镇筛选项（替代旧 /members/towns） */
export function getMemberApplyDistricts(): Promise<string[]> {
  return hsGet<string[]>('/member-applies/districts');
}

/** 养殖户社区筛选项：可按区镇过滤 */
export function getMemberApplyCommunities(query?: HsQuery): Promise<string[]> {
  return hsGet<string[]>('/member-applies/communities', query);
}

/** 养殖户整体概况（新）：养殖会员数 / 面积 / 网箱 */
export function getMemberApplyStatsOverview(query?: HsQuery): Promise<MemberApplyOverviewStats> {
  return hsGet<MemberApplyOverviewStats>('/member-applies/stats/overview', query);
}

/** 塘口整体概况（新）：塘口总数 */
export function getPondLocationStatsOverview(query?: HsQuery): Promise<PondLocationOverviewStats> {
  return hsGet<PondLocationOverviewStats>('/pond-locations/stats/overview', query);
}

/** 养殖户按区镇统计 */
export function getMemberApplyStatsByDistrict(query?: HsQuery): Promise<MemberApplyAreaStats[]> {
  return hsGet<MemberApplyAreaStats[]>('/member-applies/stats/by-district', query);
}

/** 塘口按区镇统计 */
export function getPondLocationStatsByDistrict(query?: HsQuery): Promise<PondLocationAreaStats[]> {
  return hsGet<PondLocationAreaStats[]>('/pond-locations/stats/by-district', query);
}

/** 养殖户按社区统计：可按区镇过滤 */
export function getMemberApplyStatsByCommunity(query?: HsQuery): Promise<MemberApplyAreaStats[]> {
  return hsGet<MemberApplyAreaStats[]>('/member-applies/stats/by-community', query);
}

/** 申请整体概况：产业规模面板的申请审核摘要数据源 */
export function getMemberApplyOverview(query?: HsQuery): Promise<MemberApplyOverviewStats> {
  return hsGet<MemberApplyOverviewStats>('/member-applies/stats/overview', query);
}

export function getMemberApplyStatsByCategory(query?: HsQuery): Promise<MemberGroupStats[]> {
  return hsGet<MemberGroupStats[]>('/member-applies/stats/by-category', query);
}

/** groupName：待审核 / 审核通过 / 审核拒绝 */
export function getMemberApplyStatsByAuditStatus(query?: HsQuery): Promise<MemberGroupStats[]> {
  return hsGet<MemberGroupStats[]>('/member-applies/stats/by-audit-status', query);
}

/**
 * 养殖户区划下钻：不传 district / districtId 返回区镇级，传入后返回该区镇各社区。
 * 社区码 communityCode 与官方村/社区边界编码一致，可直接用于地图定位。
 */
export function getMemberApplyStatsDrillDown(query?: HsQuery): Promise<MemberApplyAreaStats[]> {
  return hsGet<MemberApplyAreaStats[]>('/member-applies/stats/drill-down', query);
}

/** 塘口区划下钻：与养殖户同协议，返回 locationCount（塘口数） */
export function getPondLocationStatsDrillDown(query?: HsQuery): Promise<PondLocationAreaStats[]> {
  return hsGet<PondLocationAreaStats[]>('/pond-locations/stats/drill-down', query);
}

/* ------------------------------------------------------------------ */
/* 健康养殖合一统计：farm-breeding/stats                                */
/* ------------------------------------------------------------------ */

/** 「养」环节四项底数，接口一次返回，口径统一（api.md 14.1） */
export interface FarmBreedingStats {
  farmerCount: number;
  totalArea: number;
  pondCount: number;
  totalCageNumber: number;
}

export function getFarmBreedingStats(): Promise<FarmBreedingStats> {
  return hsGet<FarmBreedingStats>('/farm-breeding/stats');
}

/* ------------------------------------------------------------------ */
/* 包联黄鳝养殖户：全市 / 乡镇 / 村组四级同口径统计                    */
/* ------------------------------------------------------------------ */

/** /baolian-ponds/stats/overview：四项底数同源，替代本地快照底数 */
export interface BaolianOverviewStats {
  farmerCount: number;
  pondCount: number;
  totalArea: number;
  totalCageCount: number;
  townCount: number;
  villageCount: number;
}

/** /baolian-ponds/stats/drill-down：第一层 town（village=null），第二层 village */
export interface BaolianAreaStats {
  town: string;
  village: string | null;
  farmerCount: number;
  pondCount: number;
  totalArea: number;
  totalCageCount: number;
}

/** 全市四项底数：健康养殖 KPI 与地图统计使用同一口径 */
export function getBaolianOverview(query?: HsQuery): Promise<BaolianOverviewStats> {
  return hsGet<BaolianOverviewStats>('/baolian-ponds/stats/overview', query);
}

/**
 * 区划下钻：不传 town 返回全部乡镇；传 town 返回该乡镇下所有村组。
 * 四指标一次返回，无需再拼接 member-applies / pond-locations 两套统计。
 */
export function getBaolianDrillDown(query?: HsQuery): Promise<BaolianAreaStats[]> {
  return hsGet<BaolianAreaStats[]>('/baolian-ponds/stats/drill-down', query);
}

/** 乡镇筛选项 */
export function getBaolianTowns(): Promise<string[]> {
  return hsGet<string[]>('/baolian-ponds/towns');
}

/** 检测不合格名单：为地图养殖户点位标黄，替代本地 pond-unqualified.json */
export async function getAllUnqualifiedDetections(): Promise<
  Array<{ phone: string; memberId: number | null; detDate: string | null }>
> {
  const pageSize = 200;
  const first = await getDetectionReports({ conclusion: '不合格', page: 1, pageSize });
  const total = Number(first.total) || 0;
  const rows = [...(first.list || [])];
  for (let page = 2; page <= Math.ceil(total / pageSize); page += 1) {
    const res = await getDetectionReports({ conclusion: '不合格', page, pageSize });
    rows.push(...(res.list || []));
  }
  return rows.map(row => ({
    phone: (row.phone || '').trim(),
    memberId: row.memberId ?? null,
    detDate: row.detDate ?? null,
  }));
}

/* ------------------------------------------------------------------ */
/* 水质监测：hs_water_quality                                           */
/* ------------------------------------------------------------------ */

/** /water-qualities/stats/overview：水质总览统计 */
export interface WaterQualityOverviewStats {
  sampleCount: number;
  pondCount: number;
  memberCount: number;
  abnormalCount: number;
  passRate: number;
  avgPh: number;
  avgOxygen: number;
  avgNitrogen: number;
  avgWaterTemperature: number;
}

/** 水质总览：采样数 / 塘口数 / 会员数 / 异常数 / 合格率 */
export function getWaterQualityOverview(query?: HsQuery): Promise<WaterQualityOverviewStats> {
  return hsGet<WaterQualityOverviewStats>('/water-qualities/stats/overview', query);
}

/** 水质采样分页（详情抽屉「水质监测」页签） */
export function getWaterQualities(query?: HsQuery): Promise<PageResult<HsWaterQuality>> {
  return hsGet<PageResult<HsWaterQuality>>('/water-qualities', query);
}

export interface HsWaterQuality {
  id: number;
  personName?: string | null;
  phone?: string | null;
  depth?: number | null;
  ph?: number | null;
  oxygen?: number | null;
  nitrogen?: number | null;
  waterTemperature?: number | null;
  userId?: number | null;
  pondId: number;
  memberId?: number | null;
  createTime: string;
  province?: string | null;
  city?: string | null;
  district?: string | null;
  dxWaterId?: number | null;
}

/* ------------------------------------------------------------------ */
/* 销售交易：hs_sale                                                    */
/* ------------------------------------------------------------------ */

/** /sales/stats/by-farmer：四格 KPI（本年/往年 万元与订单数） */
export interface SaleFarmerStats {
  memberId: number;
  thisYearAmountWan: number;
  thisYearOrders: number;
  prevYearAmountWan: number;
  prevYearOrders: number;
  totalAmountWan: number;
  totalOrders: number;
}

/** 销售明细行（详情抽屉订单台账用字段） */
export interface HsSale {
  id: number;
  orderNo?: string | null;
  goodsName?: string | null;
  classifyName?: string | null;
  spec?: string | null;
  unit?: string | null;
  suttle?: number | null;
  price?: number | null;
  totalPrice?: number | null;
  settleAmount?: number | null;
  buyer?: string | null;
  tradeMarket?: string | null;
  seller?: string | null;
  dealTime?: string | null;
  memberId?: number | null;
  province?: string | null;
  district?: string | null;
}

export function getSaleStatsByFarmer(memberId: number): Promise<SaleFarmerStats> {
  return hsGet<SaleFarmerStats>('/sales/stats/by-farmer', { memberId });
}

/** 销售分页：/sales/by-farmer，dealTimeFrom/To 支持按年过滤，供详情抽屉的本年/往年页签 */
export function getSalesByFarmer(query?: HsQuery): Promise<PageResult<HsSale>> {
  return hsGet<PageResult<HsSale>>('/sales/by-farmer', query);
}

/* ------------------------------------------------------------------ */
/* 溯源：质检 / 合格证 / 养殖记录                                       */
/* ------------------------------------------------------------------ */

/** 质检主表行（塘口普检 / 入市批批检列表、详情及溯源页签） */
export interface HsDetectionReport {
  id: number;
  number?: string | null;
  entrust?: string | null;
  person?: string | null;
  phone?: string | null;
  address?: string | null;
  pondLocationName?: string | null;
  detOrg?: string | null;
  detDate?: string | null;
  samCategory?: string | null;
  samNumber?: string | null;
  detItem?: string | null;
  ret?: string | null;
  conclusion?: string | null;
  inspector?: string | null;
  type?: number | null;
  attUrl?: string | null;
  checkKind?: string | null;
  memberId?: number | null;
}

/** 质检报告子项明细（药残分项） */
export interface HsDetectionReportItem {
  id?: number;
  reportId?: number;
  itemName?: string | null;
  detItem?: string | null;
  detValue?: string | null;
  limitValue?: string | null;
  ret?: string | null;
  conclusion?: string | null;
  unit?: string | null;
  method?: string | null;
  [key: string]: unknown;
}

/** 质量安全统计面板：按日趋势点 */
export interface DetectionTrendPoint {
  date: string;
  label: string;
  reportCount: number;
  passCount: number;
  failCount: number;
}

/** 质量安全统计面板：单板块 KPI + 趋势折线 */
export type DetectionRangeType = 'week' | 'quarter' | 'year';

export interface DetectionPanelStats {
  checkKind: string;
  title: string;
  dateFrom?: string | null;
  dateTo?: string | null;
  reportCount: number;
  passCount: number;
  failCount: number;
  passRate: number;
  failRate: number;
  trend: DetectionTrendPoint[];
}

/** 三板块首屏聚合统计响应 */
export interface DetectionPanelsResponse {
  pond: DetectionPanelStats;
  market: DetectionPanelStats;
  marketQuickCheck: DetectionPanelStats;
}

/** 市场抽查（市场监管局快检）行 */
export interface HsMarketQuickCheck {
  id: number;
  city?: string | null;
  district?: string | null;
  detOrg?: string | null;
  inspectedUnit?: string | null;
  sampleCategory?: string | null;
  sampleName?: string | null;
  supplierName?: string | null;
  sampleOrigin?: string | null;
  detDate?: string | null;
  inspector?: string | null;
  detItem?: string | null;
  detValue?: string | null;
  limitValue?: string | null;
  detResult?: string | null;
  isQuickCar?: string | null;
  isHandled?: string | null;
  handleInfo?: string | null;
}

/** 溯源质检 hs_trace_qc 行（入市检测的补充口径） */
export interface HsTraceQc {
  id: number;
  sampleNo?: string | null;
  detTime?: string | null;
  detItem?: string | null;
  conclusion?: string | null;
  farmerName?: string | null;
  memberId?: number | null;
}

/** 承诺达标合格证行 */
export interface HsElectronicCert {
  id: number;
  number: string;
  name?: string | null;
  weight?: number | null;
  unit?: string | null;
  promisor?: string | null;
  detDate?: string | null;
  district?: string | null;
  memberId?: number | null;
}

/** 养殖记录（饲料投喂）行 */
export interface HsFarmingFeed {
  id: string;
  feedName?: string | null;
  number?: string | null;
  putTime?: string | null;
  farmerName?: string | null;
  memberId?: number | null;
}

/** 质检分页：checkKind=market|pond 区分入市 / 塘口检测 */
export function getDetectionReportsByFarmer(query?: HsQuery): Promise<PageResult<HsDetectionReport>> {
  return hsGet<PageResult<HsDetectionReport>>('/detection-reports/by-farmer', query);
}

export function getTraceQcsByFarmer(query?: HsQuery): Promise<PageResult<HsTraceQc>> {
  return hsGet<PageResult<HsTraceQc>>('/trace-qcs/by-farmer', query);
}

export function getElectronicCertsByFarmer(query?: HsQuery): Promise<PageResult<HsElectronicCert>> {
  return hsGet<PageResult<HsElectronicCert>>('/electronic-certs/by-farmer', query);
}

/** farmingRecordsKind → 接口子路径 */
export type FarmingRecordKind = 'feeds' | 'drugs' | 'drug-buys' | 'drug-puts';

export function getFarmingRecordsByFarmer(
  kind: FarmingRecordKind,
  query?: HsQuery,
): Promise<PageResult<HsFarmingFeed>> {
  return hsGet<PageResult<HsFarmingFeed>>(`/farming-records/${kind}/by-farmer`, query);
}

/* ------------------------------------------------------------------ */
/* 质量安全检测专题：塘口普检 / 入市批批检 / 市场抽查                   */
/* ------------------------------------------------------------------ */

/** 三板块首屏聚合统计（塘口普检 + 入市批批检 + 市场抽查） */
export function getDetectionPanelsStats(query?: {
  rangeType?: DetectionRangeType;
  days?: number;
  anchor?: 'latest' | 'today';
  dateFrom?: string;
  dateTo?: string;
}): Promise<DetectionPanelsResponse> {
  return hsGet<DetectionPanelsResponse>('/detection-reports/stats/panels', query);
}

/** 单板块统计面板：checkKind = pond（塘口普检）| market（入市批批检） */
export function getDetectionPanelStats(query: {
  checkKind: 'pond' | 'market';
  rangeType?: DetectionRangeType;
  days?: number;
  anchor?: 'latest' | 'today';
  detDateFrom?: string;
  detDateTo?: string;
  keyword?: string;
  district?: string;
  detItem?: string;
}): Promise<DetectionPanelStats> {
  return hsGet<DetectionPanelStats>('/detection-reports/stats/panel', query);
}

/** 塘口普检 / 入市批批检「更多>」关键字分页列表 */
export function getDetectionReports(query?: {
  checkKind?: 'pond' | 'market';
  keyword?: string;
  conclusion?: string;
  detItem?: string;
  district?: string;
  detDateFrom?: string;
  detDateTo?: string;
  days?: number;
  anchor?: 'latest' | 'today';
  page?: number;
  pageSize?: number;
}): Promise<PageResult<HsDetectionReport>> {
  return hsGet<PageResult<HsDetectionReport>>('/detection-reports', query);
}

/** 塘口普检 / 入市批批检单条详情 */
export function getDetectionReport(id: number): Promise<HsDetectionReport> {
  return hsGet<HsDetectionReport>(`/detection-reports/${encodeURIComponent(String(id))}`);
}

/** 塘口普检 / 入市批批检检测子项明细（药残分项） */
export function getDetectionReportItems(
  id: number,
  query?: { page?: number; pageSize?: number },
): Promise<PageResult<HsDetectionReportItem>> {
  return hsGet<PageResult<HsDetectionReportItem>>(
    `/detection-reports/${encodeURIComponent(String(id))}/items`,
    query,
  );
}

/** 市场抽查单板块统计面板（后端自动过滤无效供货商） */
export function getMarketQuickCheckPanelStats(query?: {
  rangeType?: DetectionRangeType;
  days?: number;
  anchor?: 'latest' | 'today';
  dateFrom?: string;
  dateTo?: string;
  keyword?: string;
  district?: string;
  detOrg?: string;
  detItem?: string;
}): Promise<DetectionPanelStats> {
  return hsGet<DetectionPanelStats>('/market-quick-checks/stats/panel', query);
}

/** 市场抽查「更多>」关键字分页列表（默认 validSupplierOnly=true） */
export function getMarketQuickChecks(query?: {
  keyword?: string;
  district?: string;
  detOrg?: string;
  detItem?: string;
  detResult?: string;
  supplierName?: string;
  dateFrom?: string;
  dateTo?: string;
  days?: number;
  anchor?: 'latest' | 'today';
  validSupplierOnly?: boolean;
  page?: number;
  pageSize?: number;
}): Promise<PageResult<HsMarketQuickCheck>> {
  return hsGet<PageResult<HsMarketQuickCheck>>('/market-quick-checks', query);
}

/** 市场抽查单条详情 */
export function getMarketQuickCheck(id: number): Promise<HsMarketQuickCheck> {
  return hsGet<HsMarketQuickCheck>(`/market-quick-checks/${encodeURIComponent(String(id))}`);
}

/** 市场抽查筛选项：区县 / 市场监管所列表 */
export function getMarketQuickCheckDistricts(): Promise<string[]> {
  return hsGet<string[]>('/market-quick-checks/districts');
}

/** 市场抽查筛选项：检测项目列表 */
export function getMarketQuickCheckDetItems(): Promise<string[]> {
  return hsGet<string[]>('/market-quick-checks/det-items');
}

/** 市场抽查筛选项：检测结果列表 */
export function getMarketQuickCheckDetResults(): Promise<string[]> {
  return hsGet<string[]>('/market-quick-checks/det-results');
}
