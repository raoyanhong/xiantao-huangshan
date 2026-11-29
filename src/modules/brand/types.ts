/** 品牌价值面板数据契约（左翼第一张卡片）。 */

/** 合作渠道标识，用于前端映射品牌商标素材 */
export type ChannelKey = 'bestore' | 'yonghui' | 'sams' | 'hema';

export interface BrandValue {
  /** 品牌价值数值，如 306.51 */
  value: string;
  unit: string;
  /** 徽标文案，如「中国黄鳝之都」 */
  badge: string;
}

export interface BrandHonor {
  /** 荣誉角标，如 TOP100 / 金奖 */
  badge: string;
  text: string;
}

export interface BrandHighlight {
  value: string;
  unit?: string;
  label: string;
  /** 推广条左侧展示名，缺省用 label */
  k?: string;
  /** 纯文案行，优先于 k/value 渲染 */
  text?: string;
}

export interface ChannelBrand {
  key: ChannelKey;
  name: string;
  /** 接口返回的品牌图片地址，优先于本地标识素材 */
  image?: string;
}

/** 规格行情：一条 = 某规格在某批发市场的价格与涨跌 */
export interface PriceTickerItem {
  /** 规格展示名：大 / 中 / 小 */
  spec: string;
  /** 规格样式标识：s1 / s2 / s3 */
  specKey: 's1' | 's2' | 's3';
  /** 市场简称，如「先锋市场」 */
  market: string;
  /** 市场全称，用于悬停提示 */
  marketFull: string;
  /** 当前价格（元/斤） */
  price: number;
  /** 环比涨跌百分比 */
  changePct: number;
}

export interface BrandData {
  brandValue: BrandValue;
  honors: BrandHonor[];
  highlights: BrandHighlight[];
  channels: ChannelBrand[];
  priceTicker: PriceTickerItem[];
}
