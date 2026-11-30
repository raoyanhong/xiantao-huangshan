import type { MarketWarning, PriceGuide, PriceTrend } from './types'

type SalePriceQuote = Omit<PriceGuide['quotes'][number], 'tone'> & {
  tone: 'red' | 'green' | 'neutral'
  valueTone: 'blue' | 'orange' | 'purple'
}

export interface SalePriceGuide extends Omit<PriceGuide, 'quotes'> {
  quotes: SalePriceQuote[]
}

const dayMs = 86_400_000
const dateFormatter = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Asia/Shanghai',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

const quoteRules = [
  { label: '批发价格', valueTone: 'blue', minMarkup: 7, maxMarkup: 9 },
  { label: '零售价格', valueTone: 'orange', minMarkup: 18, maxMarkup: 20 },
  { label: '中等规模', valueTone: 'purple', minMarkup: 22, maxMarkup: 24 },
  { label: '大规模', valueTone: 'blue', minMarkup: 12.5, maxMarkup: 14.5 },
] as const

export function getSaleDay(now = new Date()) {
  // 先取北京时间的日历日期，再用 UTC 日序号做跨月、跨年的日期运算。
  return Date.parse(dateFormatter.format(now)) / dayMs
}

const warningExamples = [
  { icon: 'red', title: '先锋黄鳝交易市场报价偏离基准' },
  { icon: 'yellow', title: '江汉平原农产品大市场批发价3日涨18.8%' },
  { icon: 'blue', title: '新农贸大市场批发价2日涨2.7%' },
] satisfies Omit<MarketWarning, 'time'>[]

export function createSaleWarnings(today: number): MarketWarning[] {
  // 演示预警按北京时间从当天向前排布，只展示日期。
  return warningExamples.map((warning, index) => ({
    ...warning,
    time: new Date((today - index) * dayMs).toISOString().slice(0, 10).replaceAll('-', '/'),
  }))
}

function dailyRandom(day: number, seed: number) {
  // 日期与指标共同决定随机值，刷新或滚动窗口时同一天的价格保持稳定。
  let mixed = day ^ Math.imul(seed, 0x9e3779b9)
  mixed = Math.imul(mixed ^ (mixed >>> 16), 0x85ebca6b)
  mixed = Math.imul(mixed ^ (mixed >>> 13), 0xc2b2ae35)
  return ((mixed ^ (mixed >>> 16)) >>> 0) / 2 ** 32
}

function purchasePrice(day: number) {
  return 308 + Math.floor(dailyRandom(day, 0) * 8)
}

function quotePrice(day: number, purchase: number, index: number, rule: typeof quoteRules[number]) {
  const { minMarkup, maxMarkup } = rule
  const markup = minMarkup + dailyRandom(day, index + 1) * (maxMarkup - minMarkup)
  return Math.round(purchase * (1 + markup / 100))
}

export function createSalePrices(today: number): { priceGuide: SalePriceGuide; priceTrend: PriceTrend } {
  const days = Array.from({ length: 7 }, (_, index) => today - 6 + index)
  const date = new Date(today * dayMs)
  // 价格先按角取整，环比直接使用页面显示的今昨报价计算。
  const purchase = purchasePrice(today)
  const yesterdayPurchase = purchasePrice(today - 1)
  const quotes = quoteRules.map<SalePriceQuote>((rule, index) => {
    const value = quotePrice(today, purchase, index, rule)
    const previous = quotePrice(today - 1, yesterdayPurchase, index, rule)
    const change = (value - previous) / previous * 100
    return {
      label: rule.label,
      valueTone: rule.valueTone,
      unit: '元/斤',
      value: (value / 10).toFixed(1),
      changeLabel: '环比',
      change: `${change > 0 ? '+' : ''}${change.toFixed(2)} %`,
      tone: change > 0 ? 'red' : change < 0 ? 'green' : 'neutral',
    }
  })

  return {
    priceGuide: {
      month: `${date.getUTCMonth() + 1}月${date.getUTCDate()}日`,
      purchase: { label: '当日托底收购价', value: (purchase / 10).toFixed(1), unit: '元/斤' },
      quotes,
    },
    priceTrend: {
      range: '近7天',
      labels: days.map(day => new Date(day * dayMs).toISOString().slice(5, 10)),
      values: days.map(day => purchasePrice(day) / 10),
    },
  }
}
