/** 六环节「销 · 市场销售」面板数据契约。 */
import type { KpiItem } from '@/api/types';

export interface TradeSummary {
  label: string;
  value: string;
  note?: string;
}

export interface SalePhoto {
  imageKey: string;
  caption: string;
}

export interface SaleDetail {
  label: string;
  value: string;
  note: string;
}

/** 中价·仙桃黄鳝价格指数（EPI）条目 */
export interface EpiIndex {
  name: string;
  value: number;
  /** 环比涨跌百分比 */
  changePct: number;
}

/** 水产品交易市场批发价 */
export interface MarketPrice {
  market: string;
  /** 元/斤 */
  price: number;
  changePct: number;
}

export interface ExportRecord {
  date: string;
  product: string;
  /** 数量（吨） */
  quantity: number;
  /** 货值（USD） */
  valueUsd: number;
  country: string;
}

export interface ExportCountry {
  country: string;
  tons: number;
  color: string;
}

/** 交易统计三行汇总的权威数值（金额单位万元、笔数为整数），优先于按均价推算 */
export interface TradeTotals {
  /** 最新月份标签，如 2026-11 */
  monthLabel: string;
  monthAmount: number;
  yearAmount: number;
  yearOrders: number;
  dayAmount: number;
  dayOrders: number;
}

/**
 * 月度综合均价：大/中/小规格等权月均（元/斤）。
 * values 与 labels 一一对应，缺规格的月份以 null 占位，折线在该段断开。
 */
export interface TradeStat {
  labels: string[];
  values: (number | null)[];
  axis: string[];
  summaries: TradeSummary[];
  totals?: TradeTotals;
}

/** 当日销售价格指导：托底收购价 + 四档价格与环比 */
export interface PriceGuide {
  month: string;
  purchase: { label: string; value: string; unit: string };
  quotes: Array<{
    label: string;
    value: string;
    unit: string;
    changeLabel: string;
    change: string;
    tone: 'red' | 'green';
    badge?: string;
  }>;
}

/** 销售行情走势（近 7 天） */
export interface PriceTrend {
  range: string;
  labels: string[];
  values: number[];
}

/** 市场波动预警条目 */
export interface MarketWarning {
  icon: 'red' | 'yellow' | 'blue';
  title: string;
  time: string;
}

/** 市场分析：统计 + 销售排行 */
export interface MarketAnalysis {
  stats: Array<{ label: string; value: string; unit: string; tone: 'red' | 'orange' | 'purple' }>;
  rank: Array<{ badge: string; name: string; value: string; unit: string; percent: number }>;
}

/** 市场推广标签行 */
export interface Promotion {
  tabs: string[];
  rows: Array<{ label: string; value: string; tag?: string; tone?: 'red' | 'green' | 'blue' | 'purple' }>;
}

export interface SaleChainData {
  kpis: KpiItem[];
  priceGuide: PriceGuide;
  priceTrend: PriceTrend;
  warnings: MarketWarning[];
  marketAnalysis: MarketAnalysis;
  promotion: Promotion;
  trade: TradeStat;
  marketExpansion: {
    photos: SalePhoto[];
    details: SaleDetail[];
  };
  epi: EpiIndex[];
  marketPrices: MarketPrice[];
  exports: ExportRecord[];
  exportCountries: ExportCountry[];
  brandPromotion: {
    photos: SalePhoto[];
    details: SaleDetail[];
  };
}
