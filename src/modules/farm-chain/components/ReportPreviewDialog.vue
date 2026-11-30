<template>
  <GlassDialog
    :open="open"
    :title="dialogTitle"
    width="1180px"
    height="calc(100% - 52px)"
    dialog-class="report-dialog"
    :z-index="95"
    destroy-on-close
    @close="emit('close')"
  >
    <template #header-extra>
      <a class="rp-open" :href="url" target="_blank" rel="noopener noreferrer">
        在新窗口打开 ↗
      </a>
    </template>

    <div class="rp-body">
      <iframe
        v-if="open && url"
        :key="url"
        class="rp-frame"
        :src="url"
        :title="dialogTitle"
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
  </GlassDialog>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import GlassDialog from '@/components/common/GlassDialog.vue';

const props = defineProps<{
  open: boolean;
  url: string;
  title?: string;
  code?: string;
}>();

const emit = defineEmits<{ close: [] }>();

/** 与销售明细弹框共用 GlassDialog 外壳：菱形标题 + 统一关闭按钮 */
const dialogTitle = computed(() => {
  const title = props.title || '报告预览';
  return props.code ? `${title} 编号 ${props.code}` : title;
});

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

<style scoped>
/* 外壳沿用 GlassDialog（与销售明细一致），仅保留报告页自身的白底边框与加载态 */
.report-dialog .rp-open {
  margin-left: auto;
  height: 32px;
  padding: 0 16px;
  border: 1px solid #eaf6ff;
  border-radius: 4px;
  background: linear-gradient(180deg, #ffffff 0%, #cbe5f8 100%);
  font-size: 16px;
  line-height: 30px;
  color: #164387;
  text-decoration: none;
  white-space: nowrap;
}
.report-dialog .rp-open:hover {
  color: #2371f7;
}
:global(#stage .report-dialog .xgd-close) {
  margin-left: 12px;
}

.report-dialog .rp-body {
  position: relative;
  flex: 1;
  min-height: 0;
  margin: 10px 0 4px;
  border: 1px solid #8dceff;
  border-radius: 4px;
  background: #ffffff;
  overflow: hidden;
}
.report-dialog .rp-frame {
  display: block;
  width: 100%;
  height: 100%;
  border: 0;
  background: #ffffff;
}
.report-dialog .rp-state {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  background: #ffffffd9;
  font-size: 16px;
  color: #164387;
}
.report-dialog .rp-state.is-blocked {
  flex-direction: column;
  gap: 14px;
  padding: 24px;
  background: #ffffffeb;
  text-align: center;
}
.report-dialog .rp-state.is-blocked p {
  margin: 0;
  font-size: 16px;
  line-height: 22px;
  color: #164387;
}
.report-dialog .rp-btn {
  height: 32px;
  padding: 0 16px;
  border: 1px solid #eaf6ff;
  border-radius: 4px;
  background: linear-gradient(180deg, #ffffff 0%, #cbe5f8 100%);
  font-size: 16px;
  line-height: 30px;
  color: #164387;
  text-decoration: none;
}
.report-dialog .rp-btn:hover {
  color: #2371f7;
}
.report-dialog .rp-spinner {
  flex: none;
  width: 16px;
  height: 16px;
  border: 2px solid #eaf6ff;
  border-top-color: #2371f7;
  border-radius: 50%;
  animation: rp-spin 0.8s linear infinite;
}
@keyframes rp-spin {
  to {
    transform: rotate(360deg);
  }
}
</style>
