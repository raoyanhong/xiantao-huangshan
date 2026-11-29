/** 产业规模面板数据契约（左翼第二张卡片）。 */

/** 规模指标标识，用于前端映射图标 */
export type ScaleKey = 'farmers' | 'area' | 'ponds' | 'cages' | 'monitor';

export interface ScaleStat {
  key: ScaleKey;
  label: string;
  value: string;
  unit: string;
}

/** 村组汇总：户数 / 养殖面积（亩）/ 网箱（口） */
export interface VillageRankItem {
  village: string;
  households: number;
  areaMu: number;
  cages: number;
  /** 统计汇总中未能归属到具体村组的会员 */
  unknown?: boolean;
}

/** 会员统计口径说明 */
export interface IndustryMeta {
  memberTotal: number;
  memberDetailRows: number;
  areaMu: number;
  cages: number;
  source: string;
  note: string;
  villageTotal: number;
  villageListed: number;
  villageListedHouseholds: number;
  unassignedHouseholds: number;
}

export interface IndustryScaleData {
  scales: ScaleStat[];
  /** 户数排行，按会员户数降序（mock=村组，真实接口=镇街） */
  villageRank: VillageRankItem[];
  meta: IndustryMeta;
  /** 排行维度标签：mock 为「村组」，真实接口为「镇街」 */
  rankDimension?: '村组' | '镇街';
}
