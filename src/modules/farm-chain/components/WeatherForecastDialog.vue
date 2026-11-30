<template>
  <GlassDialog
    :open="open"
    title="近7日预报"
    width="852px"
    height="294px"
    dialog-class="wf-dialog"
    @close="emit('close')"
  >
    <template #header-extra>
      <button class="wf-refresh" type="button" :disabled="loading" @click="refresh">
        刷新
      </button>
    </template>

    <div v-if="days.length" class="wf-days">
      <article v-for="(day, index) in days" :key="day.date" class="wf-day">
        <div class="wf-day-head">
          <b>{{ dayLabel(day.date, index) }}</b>
          <span>{{ monthDay(day.date) }}</span>
        </div>
        <WeatherIcon :code="day.weatherCode" :size="40" />
        <div class="wf-temps">
          <b>{{ Math.round(day.tempMax) }}°</b>
          <i>{{ Math.round(day.tempMin) }}°</i>
        </div>
        <p class="wf-meta"><span>降水</span><b>{{ Math.round(day.precipitationProbability) }}%</b></p>
        <p class="wf-meta"><span>风</span><b>{{ Math.round(day.windMax) }}<i>km/h</i></b></p>
      </article>
    </div>
    <div v-else class="wf-empty">{{ failed ? '预报刷新失败，请稍后重试' : '暂无预报数据' }}</div>
  </GlassDialog>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue';
import GlassDialog from '@/components/common/GlassDialog.vue';
import WeatherIcon from './WeatherIcon.vue';
import { getWeather } from '@/api/modules/weather';
import type { WeatherDaily, WeatherData } from '../types';

const props = defineProps<{
  open: boolean;
  /** 面板已加载的气象数据；无数据时弹框显示空态 */
  weather?: WeatherData | null;
}>();

const emit = defineEmits<{ close: [] }>();

const days = ref<WeatherDaily[]>([]);
const loading = ref(false);
const failed = ref(false);

/** 打开时先用面板数据渲染，刷新按钮再单独拉取最新 7 日预报 */
watch(
  () => props.open,
  open => {
    if (!open) return;
    days.value = props.weather?.daily.slice(0, 7) ?? [];
    failed.value = false;
  },
  { immediate: true },
);

watch(
  () => props.weather,
  weather => {
    if (!props.open) return;
    days.value = weather?.daily.slice(0, 7) ?? [];
  },
);

async function refresh() {
  if (loading.value) return;
  loading.value = true;
  failed.value = false;
  try {
    const weather = await getWeather();
    if (!props.open) return;
    days.value = weather.daily.slice(0, 7);
  } catch {
    failed.value = true;
  } finally {
    loading.value = false;
  }
}

const WEEK = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];

function dayLabel(date: string, index: number) {
  if (index === 0) return '今天';
  if (index === 1) return '明天';
  const value = new Date(`${date}T00:00:00`);
  return Number.isNaN(value.getTime()) ? date : WEEK[value.getDay()];
}

function monthDay(date: string) {
  const [, month, day] = date.split('-');
  return `${Number(month)}/${Number(day)}`;
}
</script>

<style scoped>
/* 弹框外壳：沿用系统 GlassDialog，背景 / 边框 / 字色按设计稿刷新 */
:global(#stage .el-dialog.xt-glass-dialog.wf-dialog) {
  width: 852px;
  height: 294px;
  border: 1px solid #eaf6ff;
  border-radius: 4px;
  background: linear-gradient(180deg, #ffffff 0%, #cbe5f8 100%);
  box-shadow: 0 4px 20px 0 #8dceff80 inset, 0 12px 30px #0a4f8a2b;
  color: #164387;
  font-size: 16px;
}
:global(#stage .el-dialog.xt-glass-dialog.wf-dialog .el-dialog__header) {
  border-bottom-color: #eaf6ff;
  background: transparent;
}
/* 刷新按钮贴右，关闭按钮紧随其后 */
:global(#stage .wf-dialog .xgd-close) {
  margin-left: 12px;
}
.wf-refresh {
  margin-left: auto;
  min-width: 64px;
  height: 32px;
  padding: 0 16px;
  border: 1px solid #eaf6ff;
  border-radius: 4px;
  background: linear-gradient(180deg, #ffffff 0%, #cbe5f8 100%);
  font-family: inherit;
  font-size: 16px;
  line-height: 30px;
  color: #164387;
  cursor: pointer;
}
.wf-refresh:hover:not(:disabled) {
  background: linear-gradient(180deg, #ffffff 0%, #dcefff 100%);
}
.wf-refresh:disabled {
  opacity: 0.6;
  cursor: default;
}

.wf-days {
  display: grid;
  flex: 1;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  gap: 8px;
  min-height: 0;
}
.wf-day {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: space-between;
  gap: 4px;
  min-width: 0;
  padding: 10px 6px;
  border: 1px solid #eaf6ff;
  border-radius: 4px;
  background: linear-gradient(180deg, #ffffff 0%, #eaf6ff 100%);
  color: #164387;
  text-align: center;
  transition: box-shadow 0.15s;
}
.wf-day:hover {
  box-shadow: 0 4px 14px #2b7cc426;
}
.wf-day-head {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
}
.wf-day-head b {
  font-size: 16px;
  font-weight: 700;
}
.wf-day-head span {
  font-size: 16px;
}
.wf-temps {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  font-family: Bebas, 'Microsoft YaHei', sans-serif;
  font-size: 20px;
  line-height: 22px;
  letter-spacing: 0.5px;
}
.wf-temps b {
  font-weight: 400;
  color: #e23a32;
}
.wf-temps i {
  font-style: normal;
  color: #2371f7;
}
.wf-meta {
  display: flex;
  align-items: baseline;
  gap: 4px;
  margin: 0;
  font-size: 14px;
  line-height: 18px;
  white-space: nowrap;
}
.wf-meta b {
  font-family: Bebas, 'Microsoft YaHei', sans-serif;
  font-size: 16px;
  font-weight: 400;
  color: #0e9b62;
}
.wf-meta b i {
  font-family: 'Microsoft YaHei', 'PingFang SC', sans-serif;
  font-size: 12px;
  font-style: normal;
  color: #4b83b4;
}
.wf-empty {
  display: flex;
  flex: 1;
  align-items: center;
  justify-content: center;
  font-size: 16px;
  color: #4b83b4;
}

/* 深色主题 */
:global(body.dark #stage .el-dialog.xt-glass-dialog.wf-dialog) {
  border-color: #1b5a93;
  background: linear-gradient(180deg, #0b2e57fa, #061c3bfa);
  color: #d8ecff;
}
:global(body.dark #stage .el-dialog.xt-glass-dialog.wf-dialog .el-dialog__header) {
  border-bottom-color: #1b5a93;
}
:global(body.dark) .wf-refresh {
  border-color: #1b5a93;
  background: linear-gradient(180deg, #0d3a6b 0%, #0a2a52 100%);
  color: #d8ecff;
}
:global(body.dark) .wf-day {
  border-color: #1b5a93;
  background: linear-gradient(180deg, #0d3a6bcc 0%, #0a2a52cc 100%);
  color: #d8ecff;
}
:global(body.dark) .wf-meta,
:global(body.dark) .wf-meta b i {
  color: #8fbee4;
}
</style>
