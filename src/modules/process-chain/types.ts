/** 六环节「加 · 精深加工」面板数据契约。 */
import type { KpiItem } from '@/api/types';

export interface ProcessCompany {
  /** 企业编号，如 XT-JG-2026-001 */
  id: string;
  name: string;
  /** 简称 */
  short: string;
  town: string;
  /** 所属园区 / 片区 */
  area: string;
  lon: number;
  lat: number;
  /** 企业联系人 */
  contact: {
    name: string;
    phone: string;
  };
  /** 主营产品描述 */
  products: string;
  /** 企业简介 */
  description: string;
}

export interface ProcessProduct {
  name: string;
  /** 产品图片资源键 */
  imageKey: string;
}

export interface ProcessRegion {
  name: string;
  /** 销售占比（%） */
  percent: number;
  color: string;
}

export interface ProcessChainData {
  kpis: KpiItem[];
  companies: ProcessCompany[];
  products: ProcessProduct[];
  regions: ProcessRegion[];
}
