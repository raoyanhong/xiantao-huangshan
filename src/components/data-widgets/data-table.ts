/** 通用表格列配置（DataTable.vue） */
export interface DataTableColumn {
  /** 列标识，同时作为 cell-${prop} 插槽名；纯展示列（如序号）也应给唯一值 */
  prop: string
  label: string
  width?: number | string
  minWidth?: number | string
  align?: 'left' | 'center' | 'right'
  /** 预设单元格样式：no 序号 / code 编号 / num 数值 / time 时间 / status 状态 */
  cellStyle?: 'no' | 'code' | 'num' | 'time' | 'status'
  /** 显示值格式化 */
  formatter?: (value: any, row: any, index: number) => string
  /** 状态色：仅 cellStyle 为 status 时生效 */
  tone?: 'good' | 'mid' | 'bad' | 'none' | ((row: any) => 'good' | 'mid' | 'bad' | 'none')
  fixed?: boolean | 'left' | 'right'
  showOverflowTooltip?: boolean
  sortable?: boolean
  className?: string
}
