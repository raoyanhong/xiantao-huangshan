/**
 * 养殖户详情「销售 / 追溯」真实数据适配层。
 *
 * 上游页面仍沿用 mock/farmerProfile 的数据契约，这里在 useHsApi=true 且
 * 户档带 xthsyzt 会员 id（farmer.id = HS-M-<id>）时改走真实接口：
 * - 销售四格   ← /sales/stats/by-farmer
 * - 销售明细   ← /sales/by-farmer?memberId=&dealTimeFrom=&dealTimeTo=
 * - 养殖记录   ← /farming-records/feeds/by-farmer
 * - 合格证     ← /electronic-certs/by-farmer
 * - 入市/塘口检测 ← /detection-reports/by-farmer?checkKind=market|pond
 * - 水质监测   ← /water-qualities?memberId=
 * 请求失败回退 mock；真实接口返回空列表是合法结果，不伪造记录。
 *
 * 口径说明：销售 / 检测 / 合格证 / 养殖记录按 hs_member_apply.id 关联，
 * 而地图户档 id 是 hs_member.id；这里先用姓名 + 手机号把会员解析成申请 id。
 */
import {
  HS_API_ENABLED,
  getDetectionReportsByFarmer,
  getElectronicCertsByFarmer,
  getFarmingRecordsByFarmer,
  getSaleStatsByFarmer,
  getSalesByFarmer,
  getWaterQualities,
  resolveMemberApplyId,
  type HsDetectionReport,
  type HsElectronicCert,
  type HsFarmingFeed,
  type HsSale,
  type HsWaterQuality,
} from '@/api/hs-api';
import {
  fetchFarmerSales as mockSales,
  fetchFarmerSalesOrders as mockOrders,
  fetchFarmerTrace as mockTrace,
} from '@/modules/farm-chain/mock/farmerProfile';
import type {
  FarmerSalesOrderPage,
  FarmerSalesPeriod,
  FarmerSalesSummary,
  FarmerTraceRecord,
  FarmerTraceTabKey,
} from '@/modules/farm-chain/mock/farmerProfile';

/** 从地图户档 id（HS-M-<id>）解析 xthsyzt 会员 id；演示 POI 户档无会员 id */
function memberIdOf(farmerId: string): number | null {
  const match = /^HS-M-(\d+)$/.exec(farmerId || '');
  if (!match) return null;
  const id = Number(match[1]);
  return Number.isFinite(id) && id > 0 ? id : null;
}

function dateText(value?: string | null): string {
  return (value || '').slice(0, 10);
}

function money(value: number | null | undefined): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : 0;
}

function statusOf(conclusion?: string | null): FarmerTraceRecord['status'] {
  const text = (conclusion || '').trim();
  if (!text) return undefined;
  if (/不合格|阳性|超标|异常/.test(text)) return 'alert';
  if (/待复检|可疑|复检/.test(text)) return 'warn';
  return 'normal';
}

/* ------------------------------------------------------------------ */
/* 销售                                                               */
/* ------------------------------------------------------------------ */

export async function fetchFarmerSales(farmerId: string): Promise<FarmerSalesSummary> {
  const memberId = memberIdOf(farmerId);
  if (!HS_API_ENABLED || memberId === null) return mockSales(farmerId);
  try {
    const applyId = (await resolveMemberApplyId(memberId)) ?? memberId;
    const stats = await getSaleStatsByFarmer(applyId);
    return {
      yearVolume: money(stats.thisYearAmountWan),
      yearOrders: money(stats.thisYearOrders),
      prevVolume: money(stats.prevYearAmountWan),
      prevOrders: money(stats.prevYearOrders),
    };
  } catch {
    return mockSales(farmerId);
  }
}

/** 销售订单一年区间：本年为当前自然年，往年为上一年 */
function yearRange(period: FarmerSalesPeriod): { from: string; to: string } {
  const now = new Date();
  const year = now.getFullYear() - (period === 'prev' ? 1 : 0);
  return { from: `${year}-01-01`, to: `${year}-12-31` };
}

function saleOrderOf(row: HsSale) {
  const goods = (row.goodsName || row.classifyName || '黄鳝').trim();
  const spec = (row.spec || '').trim();
  return {
    id: row.orderNo || `HS-XS-${row.id}`,
    date: dateText(row.dealTime),
    customer: (row.buyer || row.tradeMarket || '—').trim(),
    category: spec && spec !== goods ? `${goods}（${spec}）` : goods,
    quantity: Math.round(money(row.suttle)),
    amount: Math.round(money(row.settleAmount ?? row.totalPrice)),
    status: '已完成' as const,
  };
}

export async function fetchFarmerSalesOrders(
  farmerId: string,
  period: FarmerSalesPeriod,
  page = 1,
  pageSize = 9,
): Promise<FarmerSalesOrderPage> {
  const memberId = memberIdOf(farmerId);
  if (!HS_API_ENABLED || memberId === null) {
    return mockOrders(farmerId, period, page, pageSize);
  }
  const { from, to } = yearRange(period);
  try {
    const applyId = (await resolveMemberApplyId(memberId)) ?? memberId;
    const res = await getSalesByFarmer({
      memberId: applyId,
      dealTimeFrom: from,
      dealTimeTo: to,
      page,
      size: pageSize,
    });
    const list = (res.list || []).map(saleOrderOf);
    // 真实接口按页返回，合计取当前页；页面据此显示「本页合计」避免口径误导
    return {
      list,
      total: Math.max(0, Number(res.total) || 0),
      page: Math.max(1, Number(res.page) || page),
      pageSize: Math.max(1, Number(res.pageSize) || pageSize),
      summary: (res.list || []).reduce(
        (acc, row) => ({
          quantity: acc.quantity + Math.round(money(row.suttle)),
          amount: acc.amount + Math.round(money(row.settleAmount ?? row.totalPrice)),
        }),
        { quantity: 0, amount: 0 },
      ),
      scope: 'page',
    };
  } catch {
    return mockOrders(farmerId, period, page, pageSize);
  }
}

/* ------------------------------------------------------------------ */
/* 溯源                                                               */
/* ------------------------------------------------------------------ */

function feedTrace(row: HsFarmingFeed): FarmerTraceRecord {
  return {
    date: dateText(row.putTime),
    type: '养殖记录',
    content: `${row.feedName || '饲料'} 投喂：${row.number || '—'}`,
    status: 'normal',
    statusText: '正常',
  };
}

function certTrace(row: HsElectronicCert): FarmerTraceRecord {
  // 合格证报告按接口返回的 number 拼地址；缺失则保持纯文本
  const number = (row.number || '').trim();
  return {
    date: dateText(row.detDate || number.slice(0, 8)),
    type: '承诺达标合格证',
    content: `合格证编号 ${number || '—'}`,
    number: number || undefined,
    status: 'normal',
    statusText: '合格',
  };
}

function detectionTrace(row: HsDetectionReport, kind: 'market' | 'pond'): FarmerTraceRecord {
  const status = statusOf(row.conclusion);
  // 检测报告按接口主键 id 拼地址；id 缺失或非法则不生成链接
  const rawId = Number(row.id);
  return {
    date: dateText(row.detDate),
    type: kind === 'market' ? '入市检测' : '塘口检测',
    content: `${row.detItem || '检测项目'} 检测结果：${row.conclusion || '—'}`,
    id: Number.isFinite(rawId) && rawId > 0 ? String(rawId) : undefined,
    status,
    statusText: row.conclusion || undefined,
  };
}

function waterTrace(row: HsWaterQuality): FarmerTraceRecord {
  const metrics = [
    `pH ${row.ph ?? '—'}`,
    `溶氧 ${row.oxygen ?? '—'} mg/L`,
    `氨氮 ${row.nitrogen ?? '—'} mg/L`,
  ].join(' · ');
  return { date: dateText(row.createTime), type: '水质监测', content: metrics, status: 'normal', statusText: '已采样' };
}

export async function fetchFarmerTrace(
  farmerId: string,
  tab: FarmerTraceTabKey,
): Promise<FarmerTraceRecord[]> {
  const memberId = memberIdOf(farmerId);
  if (!HS_API_ENABLED || memberId === null) return mockTrace(farmerId, tab);
  try {
    // 销售 / 检测 / 合格证 / 养殖记录按申请 id 关联；水质按会员 id，空结果时再试申请 id
    const applyId = (await resolveMemberApplyId(memberId)) ?? memberId;
    switch (tab) {
      case 'breed': {
        const res = await getFarmingRecordsByFarmer('feeds', { memberId: applyId, size: 50 });
        return (res.list || []).map(feedTrace);
      }
      case 'cert': {
        const res = await getElectronicCertsByFarmer({ memberId: applyId, size: 50 });
        return (res.list || []).map(certTrace);
      }
      case 'market': {
        const res = await getDetectionReportsByFarmer({ memberId: applyId, checkKind: 'market', size: 50 });
        return (res.list || []).map(row => detectionTrace(row, 'market'));
      }
      case 'pond': {
        const res = await getDetectionReportsByFarmer({ memberId: applyId, checkKind: 'pond', size: 50 });
        return (res.list || []).map(row => detectionTrace(row, 'pond'));
      }
      case 'water': {
        const res = await getWaterQualities({ memberId, size: 50 });
        if (res.list?.length) return res.list.map(waterTrace);
        if (applyId === memberId) return [];
        const byApply = await getWaterQualities({ memberId: applyId, size: 50 });
        return (byApply.list || []).map(waterTrace);
      }
    }
  } catch {
    return mockTrace(farmerId, tab);
  }
}
