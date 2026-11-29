<template>
  <el-dialog
    v-model="visible"
    class="xt-dialog xt-detail-dialog report-dialog"
    width="1180px"
    append-to="#stage"
    align-center
    :lock-scroll="false"
    :z-index="95"
    :show-close="false"
    destroy-on-close
    modal-class="xt-mask"
    :aria-label="title || '报告预览'"
  >
    <template #header>
      <div class="dt-head">
        <span class="dt-dia" />
        <div class="dt-txt">
          <h2>{{ title || '报告预览' }}<em v-if="code">编号 {{ code }}</em></h2>
        </div>
        <a class="rp-open" :href="url" target="_blank" rel="noopener noreferrer">
          在新窗口打开 ↗
        </a>
        <button class="dt-close" type="button" aria-label="关闭" @click="visible = false">✕</button>
      </div>
    </template>

    <div class="rp-body">
      <iframe
        v-if="visible && url"
        :key="url"
        class="rp-frame"
        :src="url"
        :title="title || '报告预览'"
        @load="onLoad"
      ></iframe>

      <div v-if="!loaded && !timedOut" class="rp-state">
        <span class="rp-spinner" aria-hidden="true"></span>
        报告加载中…
      </div>

      <div v-else-if="timedOut" class="rp-state is-blocked" role="alert">
        <p>报告页面未能正常加载，可能被目标站点限制在弹框内展示。</p>
        <a class="rp-btn" :href="url" target="_blank" rel="noopener noreferrer">
          在新窗口打开
        </a>
      </div>
    </div>
  </el-dialog>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import { useEscapeClose } from '@/composables/useEscapeClose';

const props = defineProps<{
  open: boolean;
  url: string;
  title?: string;
  code?: string;
}>();

const emit = defineEmits<{ close: [] }>();

const visible = computed({
  get: () => props.open,
  set: value => {
    if (!value) emit('close');
  },
});

useEscapeClose(visible, () => emit('close'));

const loaded = ref(false);
const timedOut = ref(false);
let timer: ReturnType<typeof setTimeout> | undefined;

function clearTimer() {
  if (timer) {
    clearTimeout(timer);
    timer = undefined;
  }
}

function reset() {
  loaded.value = false;
  timedOut.value = false;
  clearTimer();
  if (!props.open || !props.url) return;
  // 目标站点禁止嵌入时 iframe 可能既不报错也不触发 load，超时后给兜底入口
  timer = setTimeout(() => {
    if (!loaded.value) timedOut.value = true;
  }, 10000);
}

function onLoad() {
  loaded.value = true;
  timedOut.value = false;
  clearTimer();
}

watch([() => props.open, () => props.url], reset, { immediate: true });

onBeforeUnmount(clearTimer);
</script>

<style>
/* 报告预览：按报告页常规宽度展示，舞台缩放后仍不溢出 */
.el-dialog.report-dialog {
  width: 1180px;
  max-width: calc(100% - 56px);
  height: calc(100% - 52px);
  max-height: 980px;
}
.report-dialog .rp-open {
  flex: none;
  margin-right: 10px;
  padding: 5px 12px;
  border: 1px solid var(--line);
  border-radius: 6px;
  background: var(--edge);
  font-size: 12.5px;
  line-height: 18px;
  color: var(--brand-2);
  text-decoration: none;
  white-space: nowrap;
}
.report-dialog .rp-open:hover {
  border-color: var(--teal);
  color: var(--teal);
}
.report-dialog .rp-body {
  position: relative;
  flex: 1;
  min-height: 0;
  margin: 10px 18px 14px;
  border: 1px solid var(--line);
  background: #fff;
  overflow: hidden;
}
.report-dialog .rp-frame {
  display: block;
  width: 100%;
  height: 100%;
  border: 0;
  background: #fff;
}
.report-dialog .rp-state {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  background: var(--panel);
  font-size: 13.5px;
  color: var(--sub);
}
.report-dialog .rp-state.is-blocked {
  flex-direction: column;
  gap: 14px;
  padding: 24px;
  background: color-mix(in srgb, var(--panel) 92%, transparent);
  text-align: center;
}
.report-dialog .rp-state.is-blocked p {
  margin: 0;
  font-size: 13.5px;
  line-height: 20px;
  color: var(--ink);
}
.report-dialog .rp-btn {
  padding: 7px 18px;
  border-radius: 7px;
  background: var(--selected);
  font-size: 13.5px;
  line-height: 20px;
  color: #fff;
  text-decoration: none;
}
.report-dialog .rp-spinner {
  flex: none;
  width: 16px;
  height: 16px;
  border: 2px solid var(--line);
  border-top-color: var(--teal);
  border-radius: 50%;
  animation: rp-spin 0.8s linear infinite;
}
@keyframes rp-spin {
  to {
    transform: rotate(360deg);
  }
}
</style>
