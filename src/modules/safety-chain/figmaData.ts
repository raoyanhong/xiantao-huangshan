import type { KpiItem } from '@/api/types'
import type { AnnualSummaryItem, InspectionOverview } from './types'

export interface DisposalEventDetail {
  title: string
  time: string
  party: string
  location: string
  unit: string
  item: string
}

export interface SafetyFigmaData {
  package: KpiItem[]
  annualSummary: AnnualSummaryItem[]
  disposalEvent: DisposalEventDetail
  inspections: InspectionOverview[]
}

/**
 * 质量安全专题 Figma 终稿静态数据（1:1 还原用）。
 * 后续对接真实接口时，可在 Panel.vue 中将 `useSafetyChain()` 返回字段映射覆盖此处数据。
 */
export const SAFETY_FIGMA_DATA: SafetyFigmaData = {
  package: [
    { label: '专职信息员', value: '78', unit: '人' },
    { label: '包保塘口', value: '10,180', unit: '口' },
    { label: '每日录入信息', value: '2000+', unit: '条' },
    { label: '包保覆盖', value: '100', unit: '%' },
  ],
  annualSummary: [
    { label: '检测报告总数', value: '21,733', unit: '份', icon: 'report' },
    { label: '不合规报告', value: '371', unit: '份', icon: 'failed' },
    { label: '不合格率', value: '1.7', unit: '%', icon: 'rate' },
  ],
  disposalEvent: {
    title: '杨林尾镇翻身村交易市场黄鳝抽检不合格',
    time: '2026-11-29 14:20',
    party: '刘严生（养殖户 / 销售者）',
    location: '杨林尾镇翻身村交易市场，当事人待出售黄鳝 50kg',
    unit: '仙桃市农业农村局（执法人员杜关庆、吴建鹏）',
    item: '恩诺沙星，不符合 GB 31650-2019（限量≤100μg/kg）',
  },
  inspections: [
    {
      title: '塘口普检',
      stats: [
        { label: '检查报告总数', value: '148', unit: '份', tone: 'red' },
        { label: '不合规报告', value: '20', unit: '份', tone: 'orange' },
        { label: '不合格率', value: '1.35', unit: '%', tone: 'purple' },
      ],
      labels: ['11-22', '11-21', '11-23', '11-24', '11-25', '11-26', '11-27'],
      values: [34, 24, 80, 22, 60, 48, 12],
      compare: [6, 4, 8, 3, 5, 4, 2],
      dialog: 'detection',
    },
    {
      title: '入市批批检',
      stats: [
        { label: '检查报告总数', value: '108', unit: '份', tone: 'red' },
        { label: '不合规报告', value: '2', unit: '份', tone: 'orange' },
        { label: '不合格率', value: '0.02', unit: '%', tone: 'purple' },
      ],
      labels: ['11-22', '11-21', '11-23', '11-24', '11-25', '11-26', '11-27'],
      values: [34, 24, 80, 22, 60, 48, 12],
      compare: [2, 1, 3, 1, 2, 1, 1],
      dialog: 'batch',
    },
    {
      title: '市场抽查',
      stats: [
        { label: '检查报告总数', value: '148', unit: '份', tone: 'red' },
        { label: '不合规报告', value: '20', unit: '份', tone: 'orange' },
        { label: '不合格率', value: '1.35', unit: '%', tone: 'purple' },
      ],
      labels: ['11-22', '11-21', '11-23', '11-24', '11-25', '11-26', '11-27'],
      values: [34, 24, 80, 22, 60, 48, 12],
      compare: [6, 4, 8, 3, 5, 4, 2],
      dialog: 'market',
    },
  ],
}
