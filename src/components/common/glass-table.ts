/** GlassTable.vue 列配置：字段同时用于 el-table-column 与 cell-${prop} 插槽。 */
export type GlassTableCellStyle = 'text' | 'code' | 'date' | 'num' | 'amount' | 'status'

export interface GlassTableColumn {
  prop: string
  label: string
  width?: number | string
  minWidth?: number | string
  align?: 'left' | 'center' | 'right'
  cellStyle?: GlassTableCellStyle
  className?: string
  formatter?: (value: any, row: any, index: number) => string
}
