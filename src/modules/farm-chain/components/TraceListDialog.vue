<template>
  <GlassDialog
    :open="open"
    :title="title"
    width="852px"
    height="598px"
    dialog-class="trace-all-dialog"
    :z-index="90"
    :esc-suspended="escSuspended"
    @close="emit('close')"
  >
    <template #header-extra>
      <span class="tl-sub">共 {{ items.length }} 条 · 溯源记录</span>
    </template>

    <div class="tl-scroll">
      <div v-if="!items.length" class="tl-empty">暂无溯源记录</div>
      <template v-else>
        <div
          v-for="(item, i) in pageItems"
          :key="`${item.row.date}-${i}`"
          class="tl-row"
          :class="{ 'is-link': !!item.url }"
          :role="item.url ? 'button' : undefined"
          :tabindex="item.url ? 0 : undefined"
          @click="item.url && emit('preview', item)"
          @keydown.enter.prevent="item.url && emit('preview', item)"
          @keydown.space.prevent="item.url && emit('preview', item)"
        >
          <div class="tl-top">
            <span class="tl-ic" aria-hidden="true">
              <svg viewBox="0 0 16 16">
                <circle cx="8" cy="8" r="6.3" />
                <path d="M8 4.5V8l2.5 1.6" />
              </svg>
            </span>
            <span class="tl-date">{{ item.row.date }}</span>
            <i
              class="tl-dot"
              :class="`is-${item.row.status || 'normal'}`"
              :title="item.row.statusText"
            ></i>
          </div>
          <div class="tl-body">
            <b>{{ item.row.type }}</b>
            <span>{{ item.row.content }}</span>
          </div>
        </div>
      </template>
    </div>

    <div class="tl-foot">
      <span class="tl-count">第 {{ page }} / {{ pageCount }} 页 · 每页 {{ PAGE_SIZE }} 条</span>
      <div class="tl-pager">
        <button type="button" aria-label="上一页" :disabled="page <= 1" @click="go(page - 1)">‹</button>
        <button
          v-for="n in pageNumbers"
          :key="n"
          type="button"
          :class="{ on: n === page }"
          @click="go(n)"
        >
          {{ n }}
        </button>
        <button
          type="button"
          aria-label="下一页"
          :disabled="page >= pageCount"
          @click="go(page + 1)"
        >
          ›
        </button>
      </div>
    </div>
  </GlassDialog>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import GlassDialog from '@/components/common/GlassDialog.vue';
import type { FarmerTraceRecord } from '../mock/farmerProfile';

interface TraceRowView {
  row: FarmerTraceRecord;
  url: string;
  code: string;
}

const props = defineProps<{
  open: boolean;
  title: string;
  items: TraceRowView[];
  /** 上层还叠着报告预览弹框时暂停 Esc 监听，避免一次 Esc 连关两层 */
  escSuspended?: boolean;
}>();

const emit = defineEmits<{
  close: [];
  preview: [item: TraceRowView];
}>();

const PAGE_SIZE = 10;
const page = ref(1);

const pageCount = computed(() => Math.max(1, Math.ceil(props.items.length / PAGE_SIZE)));

const pageItems = computed(() => {
  const start = (page.value - 1) * PAGE_SIZE;
  return props.items.slice(start, start + PAGE_SIZE);
});

const pageNumbers = computed(() => {
  const count = pageCount.value;
  const span = 5;
  let start = Math.max(1, page.value - Math.floor(span / 2));
  const end = Math.min(count, start + span - 1);
  start = Math.max(1, end - span + 1);
  return Array.from({ length: end - start + 1 }, (_, i) => start + i);
});

function go(target: number) {
  page.value = Math.min(Math.max(1, target), pageCount.value);
}

/** 打开或切换页签（items 变化）时回到第一页 */
watch([() => props.open, () => props.title], () => {
  page.value = 1;
});
</script>

<style scoped>
/* 与销售明细弹框统一：GlassDialog 外壳 + 同款蓝框/渐变列表/分页 */
.trace-all-dialog .tl-sub {
  margin-left: auto;
  margin-right: 12px;
  font-size: 16px;
  line-height: 22px;
  color: #4b83b4;
  white-space: nowrap;
}
:global(#stage .trace-all-dialog .xgd-close) {
  margin-left: 0;
}

.trace-all-dialog .tl-scroll {
  flex: 1 1 auto;
  min-height: 0;
  border: 1px solid #8dceff;
  border-radius: 4px;
  background: linear-gradient(91.86deg, rgba(254, 254, 255, 0.88) -10.11%, rgba(220, 238, 255, 0.78) 107.13%);
  overflow: auto;
}

.trace-all-dialog .tl-row {
  border-bottom: 1px solid #eaf6ff;
}
.trace-all-dialog .tl-row:last-child {
  border-bottom: 0;
}
.trace-all-dialog .tl-row.is-link {
  cursor: pointer;
}
.trace-all-dialog .tl-row.is-link:hover .tl-body {
  background: #eaf6ff;
}
.trace-all-dialog .tl-row.is-link:focus-visible {
  outline: 2px solid #2471f7;
  outline-offset: -2px;
}

.trace-all-dialog .tl-top {
  display: flex;
  align-items: center;
  gap: 7px;
  padding: 6px 12px;
  background: rgba(234, 246, 255, 0.72);
  border-bottom: 1px solid #eaf6ff;
}
.trace-all-dialog .tl-ic {
  display: inline-flex;
  color: #2371f7;
}
.trace-all-dialog .tl-ic svg {
  width: 16px;
  height: 16px;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.4;
  stroke-linecap: round;
}
.trace-all-dialog .tl-date {
  font-family: Bebas, 'Microsoft YaHei', sans-serif;
  font-size: 17px;
  letter-spacing: 0.6px;
  color: #164387;
}
.trace-all-dialog .tl-dot {
  width: 7px;
  height: 7px;
  flex: none;
  border-radius: 50%;
  background: #63c9a0;
}

.trace-all-dialog .tl-body {
  display: flex;
  gap: 12px;
  padding: 8px 12px;
  font-size: 16px;
  line-height: 22px;
  color: #164387;
  transition: background 0.15s;
}
.trace-all-dialog .tl-body b {
  flex: none;
  width: 106px;
  font-weight: 700;
  color: #164387;
}
.trace-all-dialog .tl-body span {
  flex: 1;
  min-width: 0;
  color: #164387;
}

.trace-all-dialog .tl-empty {
  padding: 48px 0;
  text-align: center;
  font-size: 16px;
  color: #4b83b4;
}

.trace-all-dialog .tl-foot {
  flex: none;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding-top: 8px;
}
.trace-all-dialog .tl-count {
  font-size: 16px;
  line-height: 22px;
  font-weight: 700;
  color: #164387;
}
.trace-all-dialog .tl-pager {
  display: flex;
  align-items: center;
  gap: 4px;
}
.trace-all-dialog .tl-pager button {
  min-width: 26px;
  height: 26px;
  padding: 0 6px;
  border: 1px solid rgba(143, 199, 232, 0.9);
  border-radius: 4px;
  background: rgba(255, 255, 255, 0.92);
  font-family: inherit;
  font-size: 16px;
  font-weight: 700;
  line-height: 1;
  color: #164387;
  cursor: pointer;
}
.trace-all-dialog .tl-pager button:hover:not(:disabled) {
  border-color: #2471f7;
  color: #2471f7;
}
.trace-all-dialog .tl-pager button.on {
  border-color: #2471f7;
  background: #2471f7;
  color: #ffffff;
}
.trace-all-dialog .tl-pager button:disabled {
  opacity: 0.45;
  cursor: default;
}
</style>
