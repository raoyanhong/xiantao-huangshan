/** 行政预警条目（假数据，来自 public/mock/admin-warning.json）。 */
export interface AdminWarning {
  id: string;
  /** 预警级别：red 高 / yellow 中 / blue 提示 */
  level: 'red' | 'yellow' | 'blue';
  /** 企业名称：卡片不展示，仅用于 hover 提示 */
  company?: string;
  /** 卡片主行：处罚事由 */
  title: string;
  /** 卡片副行：处罚结果 */
  summary: string;
  date: string;
  /** 政务公开详情页地址 */
  detailUrl: string;
}

import warnRed from '@/assets/image/process/warn-red.png'
import warnYellow from '@/assets/image/process/warn-yellow.png'
import warnBlue from '@/assets/image/process/warn-blue.png'

/** 图标资源映射：使用 Desktop/image 提供的预警图标。 */
export const WARNING_ICONS: Record<AdminWarning['level'], string> = {
  red: warnRed,
  yellow: warnYellow,
  blue: warnBlue,
};
