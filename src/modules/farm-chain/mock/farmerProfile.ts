/**
 * 养殖户详情抽屉：销售概览与溯源记录 mock 数据。
 * 目前没有真实接口；后续接入时保持导出函数签名不变，替换内部数据来源即可。
 */
export interface FarmerSalesSummary {
  /** 本年销量（万元） */
  yearVolume: number
  /** 本年订单量（笔） */
  yearOrders: number
  /** 往年销量（万元） */
  prevVolume: number
  /** 往年订单量（笔） */
  prevOrders: number
}

export type FarmerTraceTabKey = 'breed' | 'cert' | 'market' | 'pond' | 'water'

export interface FarmerTraceRecord {
  date: string
  /** 记录类型：展示为浅蓝色标签 */
  type: string
  /** 记录内容 */
  content: string
  /** 检测报告主键：入市检测 / 塘口检测拼报告地址用 */
  id?: string
  /** 承诺达标合格证编号：合格证报告拼地址用 */
  number?: string
  /** 状态圆点：normal 绿色（默认）/ warn 橙色 / alert 红色 */
  status?: 'normal' | 'warn' | 'alert'
  /** 状态说明，用作圆点悬浮提示 */
  statusText?: string
}

const SALES: FarmerSalesSummary = {
  yearVolume: 22.06,
  yearOrders: 19,
  prevVolume: 164.8,
  prevOrders: 142,
}

const TRACE: Record<FarmerTraceTabKey, FarmerTraceRecord[]> = {
  breed: [
    { date: '2026-10-26', type: '养殖记录', content: '鱼苗投喂：白鲢 120 斤', status: 'normal', statusText: '正常' },
    { date: '2026-10-25', type: '养殖记录', content: '鱼苗投喂：白鲢 120 斤', status: 'normal', statusText: '正常' },
    { date: '2026-10-25', type: '养殖记录', content: '鱼苗投喂：饲料 40 斤', status: 'normal', statusText: '正常' },
    { date: '2026-10-25', type: '养殖记录', content: '鱼苗投喂：蚯蚓 20 斤', status: 'normal', statusText: '正常' },
    { date: '2026-10-23', type: '养殖记录', content: '网箱巡检：12 口 · 无异常', status: 'normal', statusText: '正常' },
  ],
  cert: [
    { date: '2026-01-24', type: '承诺达标合格证', content: '合格证编号 42900420260124000108', status: 'normal', statusText: '合格' },
    { date: '2026-01-24', type: '承诺达标合格证', content: '合格证编号 42900420260124000107', status: 'normal', statusText: '合格' },
    { date: '2026-01-23', type: '承诺达标合格证', content: '合格证编号 42900420260123000106', status: 'normal', statusText: '合格' },
    { date: '2025-12-18', type: '承诺达标合格证', content: '合格证编号 42900420251218000111', status: 'normal', statusText: '合格' },
  ],
  market: [
    { date: '2026-01-24', type: '入市检测', content: '恩诺沙星&环丙沙星 检测结果：阴性', status: 'normal', statusText: '合格' },
    { date: '2026-01-23', type: '入市检测', content: '恩诺沙星&环丙沙星 检测结果：阴性', status: 'normal', statusText: '合格' },
    { date: '2026-01-22', type: '入市检测', content: '恩诺沙星&环丙沙星 检测结果：阴性', status: 'normal', statusText: '合格' },
    { date: '2026-01-21', type: '入市检测', content: '恩诺沙星&环丙沙星 检测结果：阴性', status: 'normal', statusText: '合格' },
  ],
  pond: [
    { date: '2025-11-29', type: '塘口检测', content: '氟苯尼考检测 检测结果：阴性', status: 'normal', statusText: '合格' },
    { date: '2025-11-29', type: '塘口检测', content: '恩诺沙星&环丙沙星检测 检测结果：阴性', status: 'normal', statusText: '合格' },
    { date: '2025-10-15', type: '塘口检测', content: '氟苯尼考检测 检测结果：阴性', status: 'normal', statusText: '合格' },
    { date: '2025-10-15', type: '塘口检测', content: '恩诺沙星&环丙沙星检测 检测结果：阴性', status: 'normal', statusText: '合格' },
  ],
  water: [
    { date: '2025-11-29', type: '水质监测', content: 'pH 7.2 · 溶氧 6.1 mg/L · 氨氮 0.32 mg/L', status: 'normal', statusText: '达标' },
    { date: '2025-10-15', type: '水质监测', content: 'pH 7.4 · 溶氧 5.8 mg/L · 氨氮 0.35 mg/L', status: 'normal', statusText: '达标' },
  ],
}

/** 销售概览：接入接口后改为按 farmerId 请求 */
export async function fetchFarmerSales(farmerId: string): Promise<FarmerSalesSummary> {
  void farmerId
  return { ...SALES }
}

/* ---------- 销售订单明细：与上方四格口径保持一致 ---------- */

export type FarmerSalesPeriod = 'year' | 'prev'
export type FarmerSalesStatus = '已完成' | '已发货' | '待结算'

export interface FarmerSalesOrder {
  /** 订单编号 */
  id: string
  /** 下单日期 yyyy-MM-dd */
  date: string
  /** 客户名称 */
  customer: string
  /** 品类 */
  category: string
  /** 数量（斤） */
  quantity: number
  /** 金额（元） */
  amount: number
  /** 订单状态 */
  status: FarmerSalesStatus
}

export interface FarmerSalesOrderPage {
  list: FarmerSalesOrder[]
  total: number
  page: number
  pageSize: number
  /** 合计口径：mock 为全量，真实接口按页返回时为当前页 */
  summary: { quantity: number; amount: number }
  scope?: 'all' | 'page'
}

/** 两个周期的目标口径：与 SALES 的本年 / 往年销量、订单量一致 */
const SALES_SCOPE: Record<FarmerSalesPeriod, { year: number; count: number; amount: number }> = {
  year: { year: 2026, count: 19, amount: 220600 },
  prev: { year: 2025, count: 142, amount: 1648000 },
}

const CUSTOMERS = [
  '仙桃市张沟镇水产批发市场',
  '仙桃市黄鳝交易中心',
  '武汉白沙洲农副产品市场',
  '仙桃市郭河镇水产合作社',
  '长沙马王堆海鲜市场',
  '仙桃市彭场镇水产行',
  '荆州两湖绿谷市场',
  '仙桃市杨林尾镇水产站',
  '南昌水产品综合批发市场',
  '仙桃市三伏潭镇供销社',
]

const CATEGORIES = [
  { name: '鲜活黄鳝（大）', price: 58 },
  { name: '鲜活黄鳝（中）', price: 52 },
  { name: '鲜活黄鳝（小）', price: 46 },
  { name: '冰鲜黄鳝', price: 38 },
]

/** 固定种子的伪随机，保证每次构建的订单明细一致 */
function createRandom(seed: number) {
  let state = seed >>> 0
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0
    return state / 4294967296
  }
}

function formatDay(time: number) {
  const d = new Date(time)
  const m = String(d.getUTCMonth() + 1).padStart(2, '0')
  const day = String(d.getUTCDate()).padStart(2, '0')
  return `${d.getUTCFullYear()}-${m}-${day}`
}

function buildOrders(period: FarmerSalesPeriod): FarmerSalesOrder[] {
  const scope = SALES_SCOPE[period]
  const rand = createRandom(period === 'year' ? 20260318 : 20250318)
  const amounts: number[] = []
  let rest = scope.amount

  // 先按随机权重拆分金额，最后一条兜底补齐，保证合计与四格完全一致
  for (let i = 0; i < scope.count - 1; i += 1) {
    const remain = scope.count - i
    const weight = 0.5 + rand()
    const cap = rest - (remain - 1) * 2000
    const amount = Math.min(
      Math.max(2000, Math.round(((rest / remain) * weight) / 100) * 100),
      cap,
    )
    amounts.push(amount)
    rest -= amount
  }
  amounts.push(rest)

  const start = Date.UTC(scope.year, 0, 6)
  const end = period === 'year' ? Date.UTC(2026, 10, 18) : Date.UTC(2025, 11, 20)
  const span = end - start

  const orders = amounts.map((amount, index) => {
    const category = CATEGORIES[Math.floor(rand() * CATEGORIES.length)] ?? CATEGORIES[0]!
    const quantity = Math.max(1, Math.round(amount / category.price))
    const status: FarmerSalesStatus =
      period === 'prev'
        ? '已完成'
        : (['已完成', '已完成', '已完成', '已发货', '待结算'] as const)[
            Math.floor(rand() * 5)
          ] ?? '已完成'
    return {
      id: '',
      date: formatDay(start + Math.round(rand() * span)),
      customer: CUSTOMERS[Math.floor(rand() * CUSTOMERS.length)] ?? CUSTOMERS[0]!,
      category: category.name,
      quantity,
      amount,
      status,
      index,
    }
  })

  orders.sort((a, b) => (a.date === b.date ? a.index - b.index : a.date < b.date ? 1 : -1))

  return orders.map((order, index) => ({
    id: `XS-${scope.year}-${String(scope.count - index).padStart(4, '0')}`,
    date: order.date,
    customer: order.customer,
    category: order.category,
    quantity: order.quantity,
    amount: order.amount,
    status: order.status,
  }))
}

const ORDER_CACHE: Partial<Record<FarmerSalesPeriod, FarmerSalesOrder[]>> = {}

function ordersOf(period: FarmerSalesPeriod) {
  if (!ORDER_CACHE[period]) ORDER_CACHE[period] = buildOrders(period)
  return ORDER_CACHE[period]
}

/** 销售订单分页：接入接口后改为按 farmerId + 周期 + 页码请求 */
export async function fetchFarmerSalesOrders(
  farmerId: string,
  period: FarmerSalesPeriod,
  page = 1,
  pageSize = 9,
): Promise<FarmerSalesOrderPage> {
  void farmerId
  const all = ordersOf(period)
  const size = Math.max(1, pageSize)
  const pageCount = Math.max(1, Math.ceil(all.length / size))
  const current = Math.min(Math.max(1, page), pageCount)
  const start = (current - 1) * size
  return {
    list: all.slice(start, start + size).map(row => ({ ...row })),
    total: all.length,
    page: current,
    pageSize: size,
    summary: all.reduce(
      (acc, row) => ({ quantity: acc.quantity + row.quantity, amount: acc.amount + row.amount }),
      { quantity: 0, amount: 0 },
    ),
  }
}

/** 溯源记录：接入接口后改为按 farmerId + 页签请求 */
export async function fetchFarmerTrace(
  farmerId: string,
  tab: FarmerTraceTabKey,
): Promise<FarmerTraceRecord[]> {
  void farmerId
  return (TRACE[tab] ?? []).map(row => ({ ...row }))
}
