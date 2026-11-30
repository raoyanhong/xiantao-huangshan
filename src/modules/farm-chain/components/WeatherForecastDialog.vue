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

    <div v-if="days.length" class="wf-week cp-wx-week">
      <article
        v-for="(day, index) in days"
        :key="day.date"
        class="cp-wx-day"
        :class="{ on: index === activeIndex }"
        @click="activeIndex = index"
      >
        <b class="d">{{ dayLabel(day.date, index) }}</b>
        <i class="dt">{{ monthDay(day.date) }}</i>
        <span class="ic"><WeatherIcon :code="day.weatherCode" :size="40" /></span>
        <b class="hi">{{ Math.round(day.tempMax) }}°</b>
        <b class="lo">{{ Math.round(day.tempMin) }}°</b>
        <span class="pp">降水 <i>{{ Math.round(day.precipitationProbability) }}%</i></span>
        <span class="wd">风 <i>{{ Math.round(day.windMax) }}</i><em>km/h</em></span>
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
/** 当前选中的高亮日；默认今天 */
const activeIndex = ref(0);
const loading = ref(false);
const failed = ref(false);

/** 打开时先用面板数据渲染，刷新按钮再单独拉取最新 7 日预报 */
watch(
  () => props.open,
  open => {
    if (!open) return;
    days.value = props.weather?.daily.slice(0, 7) ?? [];
    activeIndex.value = 0;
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
  border-bottom: 0;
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
  padding: 0 15px;
  border: 1px solid #EAF6FF;
  background: linear-gradient(180deg, #FFFFFF 0%, #CBE5F8 100%);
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

/* 7 日卡片：复用全局 .cp-wx-week / .cp-wx-day 结构，按弹框尺寸放大并与参考图对齐 */
.wf-week {
  flex: 1 1 auto;
  min-height: 0;
  gap: 10px;
  padding: 10px 4px 12px;
  box-sizing: border-box;
}
.cp-wx-day {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-start;
  min-width: 0;
  padding: 10px 5px;
  border-radius: 4px;
  background: linear-gradient(91.86deg, rgba(254, 254, 255, 0.88) -10.11%, rgba(220, 238, 255, 0.78) 107.13%);
  text-align: center;
  cursor: pointer;
  transition: border-color 0.15s, background 0.15s, box-shadow 0.15s;
}
.cp-wx-day:hover {
  border-color: #2371f7;
}
.cp-wx-day.on {
  border: 1px solid #EAF6FF;
  background: linear-gradient(180deg, #7AB7FF 0%, #2B76E8 100%);
}
.cp-wx-day .d {
  font-size: 16px;
  font-weight: 700;
  color: #164387;
  font-family: Microsoft YaHei;
}
.cp-wx-day .dt {
  font-size: 16px;
  line-height: 20px;
  color: #164387;
}
.cp-wx-day .ic {
  display: grid;
  place-items: center;
  height: 46px;
  margin: 6px 0 2px;
}
.cp-wx-day .ic svg {
  width: 40px;
  height: 40px;
}
.cp-wx-day .hi {
  font-size: 22px;
  line-height: 22px;
  color: #FF4F52;
}
.cp-wx-day .lo {
  font-size: 22px;
  line-height: 22px;
  color: #FFAE00;
}
.cp-wx-day .pp {
  margin-top: 5px;
}
.cp-wx-day .wd {
  margin-top: 2px;
}
.cp-wx-day .pp,
.cp-wx-day .wd {
  font-size: 16px;
  line-height: 22px;
  color: #164387;
}
.cp-wx-day .pp i,
.cp-wx-day .wd i,
.cp-wx-day .wd em {
  font-style: normal;
  color: #2371f7;
}
.cp-wx-day .pp i {
  font-weight: 700;
}
.cp-wx-day .wd i {
  font-size: 18px;
  font-weight: 700;
}
.cp-wx-day .wd em {
  margin-left: 2px;
  font-size: 16px;
}
/* 高亮日：白字 + 绿色降水/风速值，温度仍保留红/黄 */
.cp-wx-day.on .d,
.cp-wx-day.on .dt,
.cp-wx-day.on .pp,
.cp-wx-day.on .wd,
.cp-wx-day.on .wd em {
  color: #ffffff;
}
.cp-wx-day.on .hi {
  color: #ff4d4f;
}
.cp-wx-day.on .lo {
  color: #ffcf3f;
}
.cp-wx-day.on .ic svg {
  filter: brightness(0) invert(1);
}
.cp-wx-day.on .pp i,
.cp-wx-day.on .wd i {
  color: #35e05a;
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
:global(body.dark) .cp-wx-day {
  border-color: #1b5a93;
  background: linear-gradient(180deg, #0d3a6bcc 0%, #0a2a52cc 100%);
}
:global(body.dark) .cp-wx-day .d,
:global(body.dark) .cp-wx-day .dt,
:global(body.dark) .cp-wx-day .pp,
:global(body.dark) .cp-wx-day .wd {
  color: #d8ecff;
}

</style>
