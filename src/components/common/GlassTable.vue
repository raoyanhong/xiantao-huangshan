<template>
  <div class="xgt-wrap">
    <el-table
      class="xgt-table"
      :data="rows"
      :fit="fit"
      :row-key="rowKey"
      :show-header="showHeader"
      :empty-text="emptyText"
      :max-height="maxHeight"
      :stripe="stripe"
      @row-click="(row: any, column: any, event: Event) => emit('row-click', row, column, event)"
    >
      <el-table-column
        v-for="col in columns"
        :key="col.prop"
        :prop="col.prop"
        :label="col.label"
        :width="col.width"
        :min-width="col.minWidth"
        :align="col.align || 'left'"
        :class-name="cellClass(col)"
      >
        <template #default="scope">
          <slot
            :name="`cell-${col.prop}`"
            :row="scope.row"
            :value="scope.row[col.prop]"
            :index="scope.$index"
          >
            <span>{{ display(col, scope.row) }}</span>
          </slot>
        </template>
      </el-table-column>
      <template #empty>
        <slot name="empty">{{ emptyText }}</slot>
      </template>
    </el-table>

    <div v-if="$slots.summary" class="xgt-summary">
      <slot name="summary" />
    </div>

    <div v-if="loading" class="xgt-loading" role="status">
      <slot name="loading">正在加载…</slot>
    </div>
  </div>

  <div v-if="showPager" class="xgt-foot">
    <div class="xgt-count">
      <slot name="count" :page="page" :page-count="pageCount" :total="total" :page-size="pageSize">
        第 {{ page }} / {{ pageCount }} 页 · 每页 {{ pageSize }} 条
      </slot>
    </div>
    <Pager
      :page="page"
      :total="total"
      :page-size="pageSize"
      :span="pagerSpan"
      label="表格分页"
      @change="onPageChange"
    />
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import Pager from '@/components/data-widgets/Pager.vue';
import type { GlassTableColumn } from './glass-table';

/** 弹框内通用表格：基于 el-table，统一玻璃拟态皮肤，并可选合计行与分页。 */
defineOptions({ name: 'GlassTable' });

const props = withDefaults(
  defineProps<{
    columns: GlassTableColumn[];
    rows: any[];
    page?: number;
    total?: number;
    pageSize?: number;
    pagerSpan?: number;
    showPager?: boolean;
    showHeader?: boolean;
    stripe?: boolean;
    fit?: boolean;
    loading?: boolean;
    rowKey?: string;
    maxHeight?: string | number;
    emptyText?: string;
  }>(),
  {
    page: 1,
    total: undefined,
    pageSize: 9,
    pagerSpan: 5,
    showPager: true,
    showHeader: true,
    stripe: true,
    fit: false,
    loading: false,
    rowKey: undefined,
    maxHeight: undefined,
    emptyText: '暂无数据',
  },
);

const emit = defineEmits<{
  'update:page': [page: number];
  'page-change': [page: number];
  'row-click': [row: any, column: any, event: Event];
}>();

const total = computed(() => props.total ?? props.rows.length);
const pageCount = computed(() =>
  Math.max(1, Math.ceil(total.value / Math.max(1, props.pageSize))),
);

function cellClass(col: GlassTableColumn): string {
  return ['xgt-cell', `xgt-cell--${col.cellStyle ?? 'text'}`, col.className ?? '']
    .filter(Boolean)
    .join(' ');
}

function display(col: GlassTableColumn, row: any): string {
  const value = row?.[col.prop];
  if (col.formatter) return col.formatter(value, row, 0);
  return value == null || value === '' ? '—' : String(value);
}

function onPageChange(next: number) {
  emit('update:page', next);
  emit('page-change', next);
}
</script>

<style>
/* 表体 + 合计行共用一个轻边框，分页放在框外，贴合设计稿 */
.xgt-wrap {
  position: relative;
  flex: 1;
  min-height: 0;
  border: 1px solid rgba(143, 199, 232, 0.86);
  background: rgba(238, 248, 255, 0.58);
  overflow: hidden;
}

.xgt-table.el-table {
  --el-table-border-color: rgba(255, 255, 255, 0.9);
  --el-table-text-color: #164387;
  --el-table-header-text-color: #164387;
  --el-table-row-hover-bg-color: rgba(255, 255, 255, 0.55);
  --el-table-current-row-bg-color: transparent;
  --el-table-bg-color: transparent;
  --el-table-tr-bg-color: transparent;
  --el-table-header-bg-color: rgba(183, 222, 252, 0.52);
  --el-fill-color-lighter: rgba(255, 255, 255, 0.16);
  width: 100%;
  font-size: 16px;
  background: transparent;
}

.xgt-table.el-table::before,
.xgt-table .el-table__inner-wrapper::before {
  display: none;
}

.xgt-table .el-table__header-wrapper th.el-table__cell {
  height: 36px;
  padding: 0;
  background: rgba(183, 222, 252, 0.52);
  border-bottom: 1px solid rgba(143, 199, 232, 0.92);
}

.xgt-table .el-table__header-wrapper th .cell {
  padding: 0 8px;
  font-size: 16px;
  line-height: 22px;
  font-weight: 700;
  color: #164387;
  white-space: nowrap;
}

.xgt-table .el-table__body-wrapper td.el-table__cell {
  height: 40px;
  padding: 0;
  border-bottom: 1px solid rgba(255, 255, 255, 0.92);
}

.xgt-table .el-table__body-wrapper .cell {
  padding: 0 8px;
  font-size: 16px;
  line-height: 22px;
  color: #164387;
  white-space: nowrap;
}

.xgt-table .el-table__body tr.el-table__row--striped td.el-table__cell {
  background: rgba(255, 255, 255, 0.1);
}

.xgt-table .el-table__body tr:hover > td.el-table__cell,
.xgt-table .el-table__body tr.hover-row.el-table__row--striped > td.el-table__cell {
  background: rgba(255, 255, 255, 0.55);
}

.xgt-table .el-table__empty-block {
  min-height: 120px;
  background: rgba(238, 248, 255, 0.45);
}

.xgt-table .el-table__empty-text {
  font-size: 16px;
  color: #4b83b4;
}

.xgt-cell--code .cell {
  font-family: Bebas, 'Microsoft YaHei', sans-serif;
  font-size: 16px;
  letter-spacing: 0.5px;
  color: #164387;
}

.xgt-cell--num .cell {
  font-family: Bebas, 'Microsoft YaHei', sans-serif;
  font-size: 16px;
  font-weight: 700;
  color: #2471f7;
}

.xgt-cell--amount .cell {
  font-family: Bebas, 'Microsoft YaHei', sans-serif;
  font-size: 16px;
  font-weight: 700;
  color: #ff7b00;
}

.xgt-cell--status .cell {
  font-size: 16px;
}

.xgt-summary {
  flex: none;
  min-height: 48px;
  display: flex;
  align-items: center;
  padding: 0 8px;
  border-top: 1px solid rgba(143, 199, 232, 0.86);
  background: rgba(238, 248, 255, 0.62);
  font-size: 16px;
  font-weight: 700;
  color: #164387;
}

.xgt-loading {
  position: absolute;
  inset: 0;
  z-index: 5;
  display: grid;
  place-items: center;
  background: rgba(224, 241, 252, 0.78);
  font-size: 16px;
  color: #164387;
}

.xgt-foot {
  flex: none;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding-top: 8px;
}

.xgt-count {
  font-size: 16px;
  line-height: 22px;
  font-weight: 700;
  color: #164387;
}

.xgt-count em {
  font-family: Bebas, 'Microsoft YaHei', sans-serif;
  font-size: 16px;
  font-style: normal;
  color: #2471f7;
}

.xgt-foot .dw-pager {
  width: auto;
}

.xgt-foot .dw-pager__pages {
  gap: 4px;
  margin-left: 0;
}

.xgt-foot .dw-pager__pages button {
  min-width: 26px;
  height: 26px;
  padding: 0 6px;
  border-color: rgba(143, 199, 232, 0.9);
  background: rgba(255, 255, 255, 0.92);
  font-size: 16px;
}

.xgt-foot .dw-pager__pages button.on {
  border-color: #2471f7;
  background: #2471f7;
  color: #fff;
}

body.dark .xgt-wrap {
  border-color: rgba(49, 173, 225, 0.6);
  background: rgba(10, 42, 82, 0.82);
}

body.dark .xgt-table.el-table {
  --el-table-text-color: #d8ecff;
  --el-table-header-text-color: #d8ecff;
  --el-table-header-bg-color: rgba(14, 62, 108, 0.7);
  --el-table-row-hover-bg-color: rgba(31, 105, 168, 0.5);
}

body.dark .xgt-table .el-table__header-wrapper th.el-table__cell {
  background: rgba(14, 62, 108, 0.7);
  border-bottom-color: rgba(72, 163, 214, 0.4);
}

body.dark .xgt-table .el-table__body-wrapper td.el-table__cell {
  border-bottom-color: rgba(72, 163, 214, 0.25);
}

body.dark .xgt-table .el-table__body-wrapper .cell,
body.dark .xgt-table .el-table__header-wrapper th .cell,
body.dark .xgt-count,
body.dark .xgt-summary,
body.dark .xgt-loading {
  color: #d8ecff;
}

body.dark .xgt-summary {
  background: rgba(8, 38, 70, 0.86);
  border-top-color: rgba(49, 173, 225, 0.6);
}

body.dark .xgt-foot .dw-pager__pages button {
  border-color: rgba(49, 173, 225, 0.6);
  background: #0d3a6b;
  color: #d8ecff;
}

body.dark .xgt-foot .dw-pager__pages button.on {
  border-color: #4fc3f7;
  background: #1668b8;
  color: #fff;
}
</style>
