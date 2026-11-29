<template>
  <div class="xt-table-box" :class="{ 'is-fill': fill }">
    <el-table
      class="xt-table"
      :data="pagedRows"
      :stripe="stripe"
      :fit="fit"
      :height="height"
      :max-height="maxHeight"
      :row-key="rowKey"
      :show-header="showHeader"
      :empty-text="emptyText"
      :header-cell-style="headerCellStyle"
      @row-click="(row: any, column: any, event: Event) => emit('row-click', row, column, event)"
    >
      <el-table-column
        v-for="col in columns"
        :key="col.prop"
        :prop="col.prop"
        :label="col.label"
        :width="col.width"
        :min-width="col.minWidth"
        :align="col.align || columnAlign(col)"
        :fixed="col.fixed"
        :show-overflow-tooltip="col.showOverflowTooltip"
        :sortable="col.sortable"
        :class-name="`dt-cell dt-cell--${col.cellStyle ?? 'text'}`"
      >
        <template #default="scope">
          <slot
            :name="`cell-${col.prop}`"
            :row="scope.row"
            :value="scope.row[col.prop]"
            :index="scope.$index"
          >
            <span v-if="col.cellStyle === 'status'" :class="['dt-rate', toneClass(col, scope.row)]">
              {{ display(col, scope.row, scope.$index) }}
            </span>
            <span v-else>{{ display(col, scope.row, scope.$index) }}</span>
          </slot>
        </template>
      </el-table-column>
      <!-- 所有列都是固定宽度时，补一个弹性空列吸收剩余宽度，
           让表头底色 / 斑马纹 / 虚线分隔铺满整行（对齐手写表格的块级行视觉） -->
      <el-table-column v-if="needFiller" class-name="dt-cell dt-cell--filler" />
      <template #empty>
        <slot name="empty">{{ emptyText }}</slot>
      </template>
    </el-table>

    <div v-if="showFooter" class="xt-table-foot">
      <slot name="count" :page="page" :page-count="pageCount" :total="total" :page-size="pageSize">
        <span class="xt-table-count">
          第 {{ page }} / {{ pageCount }} 页 · 共 {{ total }} {{ unit }} · 每页 {{ pageSize }} 条
        </span>
      </slot>
      <div class="xt-table-pager">
        <button type="button" aria-label="上一页" :disabled="page <= 1" @click="go(page - 1)">‹</button>
        <button
          v-for="n in pageNumbers"
          :key="n"
          type="button"
          :class="{ on: n === page }"
          @click="go(n)"
        >{{ n }}</button>
        <button
          type="button"
          aria-label="下一页"
          :disabled="page >= pageCount"
          @click="go(page + 1)"
        >›</button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, watch } from 'vue'
import type { DataTableColumn } from './data-table'

defineOptions({ name: 'DataTable' })

const props = withDefaults(
  defineProps<{
    columns: DataTableColumn[]
    /** 全量数据；manual 模式下传当前页数据 */
    rows: any[]
    /** 每页条数，0 表示不分页 */
    pageSize?: number
    /** 当前页（支持 v-model:page） */
    page?: number
    /** 总条数，不传则取 rows.length */
    total?: number
    /** manual 模式：由外部完成分页，组件只渲染 pager */
    manual?: boolean
    /** 统计单位：条 / 台 / 家 */
    unit?: string
    stripe?: boolean
    /** 列宽自适应：关闭后严格使用列配置宽度，贴合固定栅格布局 */
    fit?: boolean
    height?: string | number
    maxHeight?: string | number
    rowKey?: string
    showHeader?: boolean
    showFooter?: boolean
    emptyText?: string
    pagerSpan?: number
    /** 撑满父容器高度（弹窗内表格用） */
    fill?: boolean
  }>(),
  {
    pageSize: 12,
    page: 1,
    total: undefined,
    manual: false,
    unit: '条',
    stripe: true,
    fit: true,
    height: undefined,
    maxHeight: undefined,
    rowKey: undefined,
    showHeader: true,
    showFooter: true,
    emptyText: '暂无数据',
    pagerSpan: 5,
    fill: false,
  },
)

const emit = defineEmits<{
  'update:page': [page: number]
  'page-change': [page: number]
  'row-click': [row: any, column: any, event: Event]
}>()

/** 列全为固定宽度时，剩余空间无单元格 → 补空列承接表头底色与斑马纹 */
const needFiller = computed(
  () => props.fit && props.columns.length > 0 && props.columns.every(col => col.width != null),
)

const total = computed(() => props.total ?? props.rows.length)
const pageCount = computed(() =>
  Math.max(1, Math.ceil(total.value / Math.max(1, props.pageSize || total.value || 1))),
)
const pagedRows = computed(() => {
  if (props.manual || !props.pageSize) return props.rows
  return props.rows.slice((props.page - 1) * props.pageSize, props.page * props.pageSize)
})

const pageNumbers = computed(() => {
  const count = pageCount.value
  const span = Math.max(1, props.pagerSpan)
  let start = Math.max(1, props.page - Math.floor(span / 2))
  const end = Math.min(count, start + span - 1)
  start = Math.max(1, end - span + 1)
  return Array.from({ length: end - start + 1 }, (_, i) => start + i)
})

watch(pageCount, count => {
  if (props.page > count) go(count)
})

function go(target: number) {
  const next = Math.min(Math.max(1, target), pageCount.value)
  if (next !== props.page) {
    emit('update:page', next)
    emit('page-change', next)
  }
}

function columnAlign(col: DataTableColumn) {
  if (col.align) return col.align
  if (col.cellStyle === 'no') return 'center'
  if (col.cellStyle === 'num' || col.cellStyle === 'time' || col.cellStyle === 'status') return 'right'
  return 'left'
}

function display(col: DataTableColumn, row: any, index: number) {
  const value = row[col.prop]
  if (col.formatter) return col.formatter(value, row, index)
  return value == null || value === '' ? '—' : String(value)
}

function toneClass(col: DataTableColumn, row: any) {
  if (typeof col.tone === 'function') return col.tone(row)
  return col.tone ?? 'none'
}

/** 表头样式交给 CSS 变量与 :deep 选择器，这里只保留必要的字体覆盖 */
const headerCellStyle = {}
</script>

<style scoped>
.xt-table-box {
  display: flex;
  flex-direction: column;
  min-height: 0;
  margin: 0 18px;
}
.xt-table-box.is-fill {
  flex: 1;
  height: 100%;
}

/* ---- el-table 皮肤：完全对齐现有手写表格（表头 / 斑马纹 / 虚线 / 字体 / 滚动条） ---- */
.xt-table {
  --el-table-border-color: var(--line);
  --el-table-border: 1px solid var(--line);
  --el-table-text-color: var(--ink);
  --el-table-header-text-color: var(--sub);
  --el-table-row-hover-bg-color: color-mix(in srgb, var(--accent) 12%, transparent);
  --el-table-current-row-bg-color: transparent;
  --el-table-bg-color: var(--edge);
  --el-table-tr-bg-color: transparent;
  --el-table-header-bg-color: var(--edge);
  --el-fill-color-lighter: color-mix(in srgb, var(--accent) 5%, transparent);
  font-size: 16px;
  background: var(--edge);
  border: 1px solid var(--line);
}
.xt-table :deep(.el-table__inner-wrapper::before) {
  display: none;
}
.xt-table :deep(.el-table__header-wrapper th.el-table__cell) {
  height: 38px;
  padding: 0;
  font-size: 16px;
  font-weight: 400;
  color: var(--sub);
  background: var(--edge);
  border-bottom: 1px solid var(--line);
}
.xt-table :deep(.el-table__header-wrapper th .cell) {
  padding: 0 4px;
  line-height: 20px;
}
.xt-table :deep(.el-table__body tr) {
  color: var(--ink);
}
.xt-table :deep(.el-table__body-wrapper td.el-table__cell) {
  height: 38px;
  padding: 0;
  border-bottom: 1px dashed color-mix(in srgb, var(--line) 45%, transparent);
}
.xt-table :deep(.el-table__body-wrapper .cell) {
  padding: 0 4px;
  line-height: 22px;
  white-space: nowrap;
}
.xt-table :deep(.el-table__body tr.hover-row > td.el-table__cell),
.xt-table :deep(.el-table__body tr.hover-row.el-table__row--striped > td.el-table__cell) {
  background: color-mix(in srgb, var(--accent) 12%, transparent);
}
/* 滚动条：与原型 6px 细滚动条一致 */
.xt-table :deep(.el-scrollbar__bar.is-vertical) {
  width: 6px;
}
.xt-table :deep(.el-scrollbar__bar.is-horizontal) {
  height: 6px;
}
.xt-table :deep(.el-scrollbar__thumb) {
  background: color-mix(in srgb, var(--line) 70%, transparent);
  border-radius: 3px;
}
.xt-table :deep(.el-scrollbar__track) {
  background: color-mix(in srgb, var(--line) 18%, transparent);
  border-radius: 3px;
}

/* ---- 单元格预设样式 ---- */
.xt-table :deep(.dt-cell--no .cell) {
  font-family: Bebas, 'Microsoft YaHei', sans-serif;
  font-size: 16px;
  color: var(--sub);
}
.xt-table :deep(.dt-cell--code .cell) {
  font-family: Bebas, 'Microsoft YaHei', sans-serif;
  font-size: 16px;
  letter-spacing: 0.5px;
  color: var(--brand);
}
.xt-table :deep(.dt-cell--num .cell) {
  font-family: Bebas, 'Microsoft YaHei', sans-serif;
  font-size: 16px;
  color: var(--accent);
}
.xt-table :deep(.dt-cell--time .cell) {
  font-size: 16px;
  color: var(--sub);
}
.xt-table :deep(.dt-cell--status .cell) {
  font-family: Bebas, 'Microsoft YaHei', sans-serif;
}
.xt-table :deep(.dt-rate) {
  font-size: 16px;
  font-weight: 400;
}
.xt-table :deep(.dt-rate.good) { color: var(--green); }
.xt-table :deep(.dt-rate.mid) { color: var(--orange); }
.xt-table :deep(.dt-rate.bad) { color: var(--red); }
.xt-table :deep(.dt-rate.none) { color: var(--gray); }

/* ---- 底部分页：沿用现有按钮风格 ---- */
.xt-table-foot {
  flex: none;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin: 10px 0 0;
  font-size: 12.5px;
  color: var(--sub);
}
.xt-table-pager {
  display: flex;
  align-items: center;
  gap: 4px;
}
.xt-table-pager button {
  min-width: 28px;
  height: 26px;
  padding: 0 7px;
  border: 1px solid var(--line);
  border-radius: 4px;
  background: var(--edge);
  color: var(--sub);
  font-size: 12.5px;
  line-height: 1;
  cursor: pointer;
}
.xt-table-pager button:hover:not(:disabled) {
  border-color: var(--brand);
  color: var(--brand);
}
.xt-table-pager button.on {
  background: var(--selected);
  border-color: var(--brand);
  color: #fff;
}
.xt-table-pager button:disabled {
  opacity: 0.45;
  cursor: default;
}
</style>
