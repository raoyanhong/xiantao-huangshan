/** 六环节「安 · 质量安全」面板数据契约。 */
import type { KpiItem } from '@/api/types';

export interface SafetyAnnualStat {
  label: string;
  value: string;
  note: string;
}

/** 塘口普检结果（仅不合格记录），字段由 detection-records 明细映射而来 */
export interface SafetyDetectionRecord {
  date: string;
  /** 检测编号 */
  number: string;
  /** 所属镇 */
  town: string;
  /** 检测类型：由检测项目归类得到 */
  type: string;
  /** 检测结果，如「阳性」 */
  result: string;
  /** 结论，如「不合格」 */
  conclusion: string;
  /** 处置环节文案 */
  disposition: string;
}

/** 市场抽检结果记录：列结构与塘口普检结果不同，额外记录来源市场、检测单位与检测人员 */
export interface SafetyMarketRecord {
  date: string;
  /** 数据来源市场 */
  market: string;
  /** 区县（原表为监管所名称） */
  region: string;
  /** 检测项目 */
  item: string;
  /** 检测值 */
  value: string;
  /** 限值 */
  limit: string;
  /** 检测单位 */
  unit: string;
  /** 检测人员，原始数据为「无」或留空时如实展示 */
  tester: string;
  /** 是否快检车 */
  fastCar: string;
  /** 检测结论，如「合格」 */
  conclusion: string;
}

/** 入市批批检结果记录 */
export interface SafetyBatchRecord {
  date: string;
  /** 批次号 */
  batch: string;
  /** 产地 / 货主 */
  origin: string;
  /** 检测项目 */
  item: string;
  /** 检测结果，如「未检出 / 检出」 */
  result: string;
  /** 结论，如「合格 / 不合格」 */
  conclusion: string;
}

export interface SafetyTrace {
  date: string;
  producer: string;
  buyer: string;
  /** 交易总量 */
  quantity: string;
  market: string;
  destination: string;
}

export interface SafetyWaterTest {
  date: string;
  farmer: string;
  pondNo: string;
  ph: string;
  ammonia: string;
  nitrite: string;
}

export interface SafetyPhoto {
  imageKey: string;
  caption: string;
}

export interface SafetyDetail {
  label: string;
  value: string;
  note: string;
}

/** 年度检测三项概览（首项通栏） */
export interface AnnualSummaryItem {
  label: string;
  value: string;
  unit: string;
  icon: 'report' | 'failed' | 'rate';
}

export type DisposalStatus = 'pending' | 'processing' | 'completed';

/** 每个状态共用一组统计和明细，缺少 rows 表示明细尚未提供。 */
export interface DisposalGroup {
  status: DisposalStatus;
  label: string;
  value: string;
  unit: string;
  tone: 'red' | 'orange' | 'purple';
  rows?: string[];
}

export interface DisposalBoard {
  groups: DisposalGroup[];
}

/** 右侧三类检测概览 */
export interface InspectionOverview {
  title: string;
  stats: Array<{ label: string; value: string; unit: string; tone: 'red' | 'orange' | 'purple' }>;
  labels: string[];
  values: number[];
  compare?: number[];
  dialog: 'detection' | 'batch' | 'market';
}

export interface SafetyChainData {
  kpis: KpiItem[];
  annual: SafetyAnnualStat[];
  /** 包保体系四项概览 */
  package: KpiItem[];
  annualSummary: AnnualSummaryItem[];
  disposal: DisposalBoard;
  inspections: InspectionOverview[];
  marketRecords: SafetyMarketRecord[];
  /** 入市批批检结果（本地假数据） */
  batchRecords: SafetyBatchRecord[];
  traces: SafetyTrace[];
  environment: {
    photo: SafetyPhoto;
    details: SafetyDetail[];
  };
  waterTests: SafetyWaterTest[];
}
