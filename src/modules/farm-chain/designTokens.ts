/** 健康养殖专题设计稿 token：颜色、指标顺序与图例配色集中维护，避免左右面板各写一份。 */
export const FARM_COLORS = {
  navy: '#164387',
  blue: '#2371F7',
  green: '#11CA14',
  red: '#FF4F52',
  orange: '#FF7B00',
  purple: '#8B5CF6',
  sub: '#4B83B4',
  line: '#8FC7E8',
  track: '#CFE6FA',
  chartLine: '#2371F7',
} as const

export type FarmTone = 'blue' | 'green' | 'red' | 'orange' | 'purple'

/** 指标卡数据：value 为已格式化的字符串，unit 与数值同排内联 */
export interface FarmMetricItem {
  label: string
  value: string
  unit: string
  tone: FarmTone
}

/** 图表图例项：key 与指标接口字段一致，color 只控制图例标记，不控制折线主色 */
export interface FarmLegendItem {
  key: string
  label: string
  color: string
}

/** 水质监测四指标（设计稿顺序：溶解氧 / 水温 / PH / 氨氮） */
export const WATER_LEGEND: FarmLegendItem[] = [
  { key: 'dissolvedOxygen', label: '溶解氧', color: FARM_COLORS.green },
  { key: 'waterTemperature', label: '水温', color: FARM_COLORS.red },
  { key: 'ph', label: 'PH', color: FARM_COLORS.blue },
  { key: 'ammoniaNitrogen', label: '氨氮', color: FARM_COLORS.purple },
]

/** 尾水监测五指标（设计稿顺序：溶解氧 / 水温 / PH / 氨氮 / 浊度） */
export const TAIL_LEGEND: FarmLegendItem[] = [
  ...WATER_LEGEND,
  { key: 'turbidity', label: '浊度', color: FARM_COLORS.orange },
]
