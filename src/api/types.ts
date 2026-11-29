/** 跨业务域复用的基础契约类型。仅描述数据结构，不含任何渲染逻辑。 */

/** 状态色调：与原型样式中的 tag / 数值配色一一对应 */
export type Tone = 'green' | 'red' | 'orange' | 'blue' | 'teal' | 'gray';

/** 指标卡：大数字 + 可选单位 + 标签 */
export interface KpiItem {
  value: string;
  unit?: string;
  label: string;
}

/** 「标签 — 值 — 备注」三列明细 */
export interface DetailItem {
  label: string;
  value: string;
  note?: string;
}

/** 带状态标签的列表行 */
export interface StatusRow {
  title: string;
  description: string;
  tag: string;
  tone?: Tone;
}

/** 排行条目：percent 为 0-100 的相对条宽 */
export interface RankItem {
  name: string;
  value: string;
  percent: number;
}

/** 图片引用：只描述契约，具体图片由模块内的资源映射解析 */
export interface ImageRef {
  imageKey: string;
  caption: string;
}
