/** 六环节「服 · 产业服务」面板数据契约。 */
import type { KpiItem } from '@/api/types';

export interface ServiceDetail {
  label: string;
  value: string;
  note: string;
}

export interface ServicePhoto {
  imageKey: string;
  caption: string;
}

export interface BankLoan {
  name: string;
  /** 客户值 */
  customerValue: number;
  /** 笔数 */
  count: number;
  /** 放贷总额（万元） */
  total: number;
}

export interface TechTraining {
  name: string;
  /** 场次描述，如「58 场」 */
  sessions: string;
  /** 参与人次描述，如「5,698 人次」 */
  participants: string;
}

export interface ServiceChainData {
  kpis: KpiItem[];
  /** 政策赋能四项指标，顺序与图标映射一致 */
  policyKpis: KpiItem[];
  policy: ServiceDetail[];
  photos: ServicePhoto[];
  banks: BankLoan[];
  insurance: ServiceDetail[];
  tech: TechTraining[];
  association: {
    photo: ServicePhoto;
    details: ServiceDetail[];
  };
}
