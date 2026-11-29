/** 六环节「种 · 种苗繁育」面板数据契约。 */
import type { KpiItem } from '@/api/types';

export interface BreedingSubject {
  /** 主体编号，如 XT-ZM-2026-001 */
  id: string;
  name: string;
  /** 地图点位标签短名（设计稿 styleSubj 使用），缺省时回落 name */
  short?: string;
  town: string;
  /** 库存量（万尾） */
  stockQty: number;
  /** 坐标来源说明，缺省表示来自权威地址坐标表（GCJ-02 已转为 WGS84） */
  coordSource?: string;
  /** 联系人 */
  contact: string;
  /** 联系电话 */
  phone?: string;
  /** 繁育量（万尾） */
  breedingQty: number;
  /** 存活量（万尾） */
  survivalQty: number;
  lon: number;
  lat: number;
  /** 备案号（点位弹窗页脚） */
  no?: string;
  /** 企业介绍文案 */
  desc?: string;
  /** 苗种产品（由统计表简介提炼，详情「产品介绍」展示） */
  products?: string[];
  /** 企业照片（相对 public 目录），用于点位弹窗与详情照片区 */
  photo?: string;
  /** 企业视频（相对 public 目录），缺省时不加载视频源 */
  video?: string;
}

export interface Expert {
  name: string;
  /** 职称 / 单位 / 脱敏联系方式 */
  title: string;
  /** 专家分类：院士专家 / 院所专家 / 省级专家 / 市级专家 */
  category: string;
  description: string;
  /** 证件照地址（public/experts 下），缺省时用占位底图 */
  avatar?: string;
}

export interface SeedChainData {
  kpis: KpiItem[];
  subjects: BreedingSubject[];
  experts: Expert[];
}
