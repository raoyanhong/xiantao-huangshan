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
    stripe: false,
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

/* ---- el-table 皮肤：与销售明细 / 种苗企业表统一（蓝框 + 无底色表头 + 渐变数据区） ---- */
.xt-table {
  --el-table-border-color: transparent;
  --el-table-border: 1px solid #8dceff;
  --el-table-text-color: #164387;
  --el-table-header-text-color: #164387;
  --el-table-row-hover-bg-color: #eaf6ff;
  --el-table-current-row-bg-color: transparent;
  --el-table-bg-color: transparent;
  --el-table-tr-bg-color: transparent;
  --el-table-header-bg-color: transparent;
  --el-fill-color-lighter: transparent;
  font-size: 16px;
  background: transparent;
  border: 1px solid #8dceff;
  border-radius: 4px;
  overflow: hidden;
}
.xt-table :deep(.el-table__inner-wrapper::before) {
  display: none;
}
.xt-table :deep(.el-table__header-wrapper th.el-table__cell) {
  height: auto;
  padding: 0;
  font-size: 16px;
  font-weight: 700;
  color: #164387;
  background: transparent;
  border-bottom: 1px solid #8fc7e888;
}
.xt-table :deep(.el-table__header-wrapper th .cell) {
  padding: 12px 10px;
  font-size: 16px;
  line-height: 22px;
  font-weight: 700;
  color: #164387;
  white-space: nowrap;
}
.xt-table :deep(.el-table__body-wrapper) {
  background: linear-gradient(91.86deg, rgba(254, 254, 255, 0.88) -10.11%, rgba(220, 238, 255, 0.78) 107.13%);
}
.xt-table :deep(.el-table__body tr) {
  color: #164387;
}
.xt-table :deep(.el-table__body-wrapper td.el-table__cell) {
  height: auto;
  padding: 0;
  border-bottom: 1px solid #eaf6ff;
  background: transparent;
}
.xt-table :deep(.el-table__body-wrapper .cell) {
  padding: 8px 10px;
  line-height: 22px;
  color: #164387;
  white-space: nowrap;
}
/* 去掉斑马纹，悬停与企业表一致 */
.xt-table :deep(.el-table__body tr.el-table__row--striped td.el-table__cell) {
  background: transparent;
}
.xt-table :deep(.el-table__body tr.hover-row > td.el-table__cell),
.xt-table :deep(.el-table__body tr.hover-row.el-table__row--striped > td.el-table__cell) {
  background: #eaf6ff;
}
.xt-table :deep(.el-table__empty-block) {
  background: transparent;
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
  font-size: 16px;
  color: #164387;
}
.xt-table :deep(.dt-cell--code .cell) {
  font-size: 16px;
  letter-spacing: 0.5px;
  color: #164387;
}
.xt-table :deep(.dt-cell--num .cell) {
  font-size: 16px;
  color: #2471f7;
}
.xt-table :deep(.dt-cell--time .cell) {
  font-size: 16px;
  color: #164387;
}
.xt-table :deep(.dt-rate) {
  font-size: 16px;
  font-weight: 400;
}
.xt-table :deep(.dt-rate.good) { color: var(--green); }
.xt-table :deep(.dt-rate.mid) { color: var(--orange); }
.xt-table :deep(.dt-rate.bad) { color: var(--red); }
.xt-table :deep(.dt-rate.none) { color: var(--gray); }

/* ---- 底部分页：与销售明细弹框保持一致 ---- */
.xt-table-foot {
  flex: none;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin: 8px 0 0;
  font-size: 16px;
  color: #164387;
  font-weight: 700;
}
.xt-table-pager {
  display: flex;
  align-items: center;
  gap: 4px;
}
.xt-table-pager button {
  min-width: 26px;
  height: 26px;
  padding: 0 6px;
  border: 1px solid rgba(143, 199, 232, 0.9);
  border-radius: 4px;
  background: rgba(255, 255, 255, 0.92);
  color: #164387;
  font-size: 16px;
  font-weight: 700;
  line-height: 1;
  cursor: pointer;
}
.xt-table-pager button:hover:not(:disabled) {
  border-color: #2471f7;
  color: #2471f7;
}
.xt-table-pager button.on {
  background: #2471f7;
  border-color: #2471f7;
  color: #fff;
}
.xt-table-pager button:disabled {
  opacity: 0.45;
  cursor: default;
}

/* 深色主题 */
body.dark .xt-table {
  border-color: #1b5a93;
  --el-table-text-color: #d8ecff;
  --el-table-header-text-color: #d8ecff;
  --el-table-header-bg-color: transparent;
  --el-table-row-hover-bg-color: #0d3a6b;
}
body.dark .xt-table :deep(.el-table__header-wrapper th.el-table__cell) {
  background: linear-gradient(90deg, #0d3a6b, #123f6e);
  border-bottom-color: #2f7fc2;
}
body.dark .xt-table :deep(.el-table__header-wrapper th .cell),
body.dark .xt-table :deep(.el-table__body tr),
body.dark .xt-table :deep(.el-table__body-wrapper .cell),
body.dark .xt-table-foot {
  color: #d8ecff;
}
body.dark .xt-table :deep(.el-table__body-wrapper) {
  background: linear-gradient(91.86deg, #0b2e57dd, #082646cc);
}
body.dark .xt-table :deep(.el-table__body-wrapper td.el-table__cell) {
  border-bottom-color: rgba(72, 163, 214, 0.25);
}
body.dark .xt-table :deep(.el-table__body tr.hover-row > td.el-table__cell) {
  background: #0d3a6b;
}
body.dark .xt-table-pager button {
  border-color: rgba(49, 173, 225, 0.6);
  background: #0d3a6b;
  color: #d8ecff;
}
body.dark .xt-table-pager button.on {
  border-color: #4fc3f7;
  background: #1668b8;
  color: #fff;
}
</style>
