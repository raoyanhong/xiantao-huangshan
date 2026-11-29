import type { KpiItem } from '@/api/types'
import type { MarketAnalysis, MarketWarning, PriceGuide, PriceTrend, SalePhoto } from './types'

export interface FigmaPriceQuote {
  label: string
  value: string
  unit: string
  changeLabel: string
  change: string
  /** 涨跌方向色：green(跌) / red(涨) */
  tone: 'red' | 'green'
  /** 价格主数值色（对齐 Figma 四格颜色） */
  valueTone: 'blue' | 'orange' | 'purple'
}

export interface FigmaPriceGuide extends Omit<PriceGuide, 'quotes'> {
  quotes: FigmaPriceQuote[]
}

export interface FigmaPromoRow {
  label: string
  value: string
  tag: string
  tone?: 'blue' | 'red' | 'green' | 'purple'
}

export interface SaleFigmaData {
  year: string
  kpis: KpiItem[]
  priceGuide: FigmaPriceGuide
  priceTrend: PriceTrend
  warnings: MarketWarning[]
  marketAnalysis: {
    domestic: MarketAnalysis
    export: MarketAnalysis
  }
  promotion: {
    tabs: ['市场拓展', '品牌推广']
    expansion: { photos: SalePhoto[]; rows: FigmaPromoRow[] }
    brand: { photos: SalePhoto[]; rows: FigmaPromoRow[] }
  }
}

/**
 * 市场销售专题 Figma 终稿静态数据（1:1 还原用）。
 * 后续对接真实接口时，可在 Panel.vue 中将 `useSaleChain()` 返回字段映射覆盖此处数据。
 */
export const SALE_FIGMA_DATA: SaleFigmaData = {
  year: '2026年',
  kpis: [
    { label: '销售覆盖', value: '31', unit: '个省市' },
    { label: '终端渠道', value: '2000+', unit: '家门店' },
    { label: '上半年销量', value: '38,198', unit: '吨' },
    { label: '上半年交易额', value: '24.83', unit: '亿USD' },
  ],
  priceGuide: {
    month: '11月26',
    purchase: { label: '当日托底收购价', value: '30.3', unit: '元/斤' },
    quotes: [
      { label: '批发价格', value: '32.8', unit: '元/斤', changeLabel: '环比', change: '-1.50 %', tone: 'green', valueTone: 'blue' },
      { label: '零售价格', value: '36.1', unit: '元/斤', changeLabel: '环比', change: '-0.28 %', tone: 'green', valueTone: 'orange' },
      { label: '中等规模', value: '37.6', unit: '元/斤', changeLabel: '环比', change: '+0.53 %', tone: 'red', valueTone: 'purple' },
      { label: '大规模', value: '34.6', unit: '元/斤', changeLabel: '环比', change: '-1.14 %', tone: 'green', valueTone: 'blue' },
    ],
  },
  priceTrend: {
    range: '近7天',
    labels: ['11-20', '11-21', '11-22', '11-23', '11-24', '11-25', '11-26'],
    values: [30.92, 30.76, 31.08, 30.89, 31.46, 31.23, 31.02],
  },
  warnings: [
    { icon: 'red', title: '白沙洲报价偏离基准', time: '2026/11/26 15:50' },
    { icon: 'yellow', title: '北京市批发价连续3天上涨，上浮 +18.8%', time: '2026/11/26 15:50' },
    { icon: 'blue', title: '深圳市批发价2日内上涨，累计+2.7%', time: '2026/11/26 15:50' },
  ],
  marketAnalysis: {
    domestic: {
      stats: [
        { label: '交易额', value: '14.8', unit: '亿', tone: 'red' },
        { label: '交易量', value: '20.1', unit: '吨', tone: 'orange' },
        { label: '成交笔数', value: '1803', unit: '笔', tone: 'purple' },
      ],
      rank: [
        { badge: 'TOP1', name: '四川省', value: '5.6', unit: '吨', percent: 84 },
        { badge: 'TOP2', name: '浙江省', value: '3.25', unit: '吨', percent: 58 },
        { badge: 'TOP3', name: '广东省', value: '2.16', unit: '吨', percent: 34 },
      ],
    },
    export: {
      stats: [
        { label: '交易额', value: '3.2', unit: '亿', tone: 'red' },
        { label: '交易量', value: '125.6', unit: '吨', tone: 'orange' },
        { label: '成交笔数', value: '248', unit: '笔', tone: 'purple' },
      ],
      rank: [
        { badge: 'TOP1', name: '日本', value: '58.2', unit: '吨', percent: 100 },
        { badge: 'TOP2', name: '韩国', value: '41.6', unit: '吨', percent: 71 },
        { badge: 'TOP3', name: '马来西亚', value: '25.8', unit: '吨', percent: 44 },
      ],
    },
  },
  promotion: {
    tabs: ['市场拓展', '品牌推广'],
    expansion: {
      photos: [{ imageKey: 'sale-promo-banner', caption: '市场拓展活动现场' }],
      rows: [
        { label: '新拓展新疆、西藏等省区市场', value: '6省区', tag: '持续开拓', tone: 'blue' },
        { label: '北京 / 上海等 12 城高端直供', value: '3,000万元', tag: '品牌直营', tone: 'red' },
        { label: '出口拓展国家和地区', value: '11个', tag: '上半年125.6吨', tone: 'green' },
      ],
    },
    brand: {
      photos: [{ imageKey: 'sale-expo', caption: '仙桃黄鳝品牌全国展会推广' }],
      rows: [
        { label: '品牌公用商标授权使用企业', value: '42家', tag: '品牌直营', tone: 'red' },
        { label: '参加全国性农产品展销活动', value: '18场', tag: '全国推广', tone: 'blue' },
        { label: '电商平台直播专场销售额', value: '1.26亿元', tag: '上半年同比+32%', tone: 'green' },
      ],
    },
  },
}
