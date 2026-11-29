<template>
  <el-dialog
    v-model="visible"
    class="xt-dialog xt-detail-dialog trace-all-dialog"
    width="720px"
    append-to="#stage"
    align-center
    :lock-scroll="false"
    :z-index="90"
    :show-close="false"
    modal-class="xt-mask"
    :aria-label="title ? `${title} · 全部记录` : '溯源记录'"
  >
    <template #header>
      <div class="dt-head">
        <span class="dt-dia" />
        <div class="dt-txt">
          <h2>{{ title }}<em>共 {{ items.length }} 条 · 溯源记录</em></h2>
        </div>
        <button class="dt-close" type="button" aria-label="关闭" @click="visible = false">✕</button>
      </div>
    </template>

    <div class="dt-table">
      <div class="dt-scroll">
        <div v-if="!items.length" class="dt-empty">暂无溯源记录</div>
        <template v-else>
          <div
            v-for="(item, i) in pageItems"
            :key="`${item.row.date}-${i}`"
            class="trace-row"
            :class="{ 'is-link': !!item.url }"
            :role="item.url ? 'button' : undefined"
            :tabindex="item.url ? 0 : undefined"
            @click="item.url && emit('preview', item)"
            @keydown.enter.prevent="item.url && emit('preview', item)"
            @keydown.space.prevent="item.url && emit('preview', item)"
          >
            <div class="tr-top">
              <span class="tr-ic" aria-hidden="true">
                <svg viewBox="0 0 16 16">
                  <circle cx="8" cy="8" r="6.3" />
                  <path d="M8 4.5V8l2.5 1.6" />
                </svg>
              </span>
              <span class="tr-date">{{ item.row.date }}</span>
              <i
                class="tr-dot"
                :class="`is-${item.row.status || 'normal'}`"
                :title="item.row.statusText"
              ></i>
            </div>
            <div class="tr-body">
              <b>{{ item.row.type }}</b>
              <span>{{ item.row.content }}</span>
            </div>
          </div>
        </template>
      </div>
    </div>

    <div class="dt-foot">
      <span class="dt-count">第 {{ page }} / {{ pageCount }} 页 · 每页 {{ PAGE_SIZE }} 条</span>
      <div class="dt-pager">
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
  </el-dialog>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useEscapeClose } from '@/composables/useEscapeClose';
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

const visible = computed({
  get: () => props.open,
  set: value => {
    if (!value) emit('close');
  },
});

useEscapeClose(
  computed(() => props.open && !props.escSuspended),
  () => emit('close'),
);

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
.trace-all-dialog .trace-row {
  cursor: default;
}
.trace-all-dialog .trace-row.is-link {
  cursor: pointer;
}
.trace-all-dialog .trace-row.is-link:focus-visible {
  outline: 2px solid var(--teal);
  outline-offset: -2px;
}
</style>
