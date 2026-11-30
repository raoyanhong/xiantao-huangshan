<template>
  <div class="dw-pager">
    <div v-if="$slots.prefix" class="dw-pager__prefix">
      <slot name="prefix" />
    </div>
    <div class="dw-pager__pages" role="group" :aria-label="label">
      <button
        class="is-arrow"
        type="button"
        :disabled="currentPage <= 1"
        aria-label="上一页"
        @click="go(currentPage - 1)"
      >‹</button>
      <button
        v-for="p in pageWindow"
        :key="p"
        type="button"
        :class="{ on: p === currentPage }"
        :aria-current="p === currentPage ? 'page' : undefined"
        @click="go(p)"
      >
        {{ p }}
      </button>
      <button
        class="is-arrow"
        type="button"
        :disabled="currentPage >= pageCount"
        aria-label="下一页"
        @click="go(currentPage + 1)"
      >›</button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'

/**
 * 通用分页控件（受控）。
 *
 * - 页码窗口、越界裁剪、上一页/下一页禁用态、深色主题都在组件内部处理；
 * - 只负责「分页按钮 + 可选前缀统计」，外层容器的内边距由使用方决定；
 * - 养殖会员列表页首用，后续表格 / 弹窗分页可直接复用：
 *   <Pager :page="page" :total="total" :page-size="10" @change="go" />
 *   change 与 update:page 同时发出，既支持事件监听也支持 v-model:page。
 */
const props = withDefaults(
  defineProps<{
    /** 当前页，1 起（受控，由父组件持有） */
    page: number
    /** 数据总条数 */
    total: number
    /** 每页条数，用于计算总页数 */
    pageSize?: number
    /** 一次展示的页码数量，默认 5（设计稿 1~5） */
    span?: number
    /** 页码组的无障碍名称 */
    label?: string
  }>(),
  { pageSize: 10, span: 5, label: '分页' },
)

const emit = defineEmits<{
  'update:page': [page: number]
  change: [page: number]
}>()

const pageCount = computed(() =>
  Math.max(1, Math.ceil(props.total / Math.max(1, props.pageSize))),
);
/** 外部传入越界页码时按总页数裁剪，避免搜索后页码残留导致空白页 */
const currentPage = computed(() =>
  Math.min(pageCount.value, Math.max(1, Math.round(props.page) || 1)),
);
const pageWindow = computed(() => {
  const count = Math.min(Math.max(1, props.span), pageCount.value);
  const start = Math.max(
    1,
    Math.min(currentPage.value - Math.floor(count / 2), pageCount.value - count + 1),
  );
  return Array.from({ length: count }, (_, i) => start + i);
});

function go(next: number) {
  const target = Math.min(pageCount.value, Math.max(1, next));
  if (target === currentPage.value) return;
  emit('update:page', target);
  emit('change', target);
}
</script>

<style scoped>
.dw-pager {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
}
.dw-pager__prefix {
  flex: none;
}
.dw-pager__pages {
  display: flex;
  align-items: center;
  gap: 5px;
  margin-left: auto;
}
.dw-pager__pages button {
  display: grid;
  place-items: center;
  min-width: 26px;
  height: 26px;
  padding: 0 5px;
  border: 1px solid #EAF6FF;
  background: linear-gradient(180deg, #FFFFFF 0%, #CBE5F8 100%);
  font-size: 16px;
  font-weight: 700;
  line-height: 1;
  color: #164387;
  cursor: pointer;
}
.dw-pager__pages button:hover:not(:disabled):not(.on) {
  border-color: #7fb4f8;
  color: #2471f7;
}
.dw-pager__pages button.on {
  border-color: #2471f7;
  background: #2471f7;
  color: #ffffff;
}
.dw-pager__pages button:disabled {
  opacity: 0.45;
  cursor: default;
}
.dw-pager__pages button:focus-visible {
  outline: 2px solid #2471f7;
  outline-offset: 1px;
}
.dw-pager__pages button.is-arrow {
  font-size: 18px;
  font-weight: 400;
}

body.dark .dw-pager__pages button {
  border-color: #1b5a93;
  background: #0d3a6b;
  color: #d8ecff;
}
body.dark .dw-pager__pages button.on {
  border-color: #4fc3f7;
  background: #1668b8;
  color: #fff;
}
</style>
