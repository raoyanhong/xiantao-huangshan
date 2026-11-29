<template>
  <div class="wqc">
    <div class="wqc-chart">
      <BaseChart :option="option" :empty="isEmpty" empty-text="该时段暂无有效数据" />
    </div>
    <div class="wqc-legend">
      <button
        v-for="metric in WATER_METRICS"
        :key="metric.key"
        type="button"
        :class="{ on: metric.key === props.metric }"
        @click="emit('select', metric.key)"
      >
        <i :style="{ background: metric.color }" />{{ metric.label }}
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import type { EChartsOption } from 'echarts';
import BaseChart from '@/components/charts/BaseChart.vue';
import type { WaterQualityHistorySeries } from '@/api/iot-water-quality';
import { WATER_METRICS, type WaterMetricKey } from '../types';

const props = defineProps<{
  series: WaterQualityHistorySeries[];
  metric: WaterMetricKey;
}>();

const emit = defineEmits<{
  select: [key: WaterMetricKey];
}>();

const MAX_POINTS = 360;
const MAX_DOTS = 120;

const timeFormatter = new Intl.DateTimeFormat('zh-CN', {
  timeZone: 'Asia/Shanghai',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
});

function formatTime(ms: number): string {
  const parts = timeFormatter.formatToParts(new Date(ms));
  const value = (type: string) => parts.find(part => part.type === type)?.value ?? '00';
  return `${value('month')}-${value('day')} ${value('hour')}:${value('minute')}`;
}

const activeMeta = computed(
  () => WATER_METRICS.find(metric => metric.key === props.metric) ?? WATER_METRICS[0]!,
);

const points = computed(() => {
  const series = props.series.find(item => item.identifier === props.metric);
  const all = series?.points ?? [];
  const step = Math.max(1, Math.ceil(all.length / MAX_POINTS));
  return all.filter((_, index) => index % step === 0 || index === all.length - 1);
});

const values = computed(() => points.value.map(point => point.value));
const isEmpty = computed(() => values.value.every(value => value == null));

/** Y 轴同时容纳实测值与标准虚线，保证界限始终可见 */
const range = computed(() => {
  const meta = activeMeta.value;
  const list = values.value.filter((value): value is number => value != null);
  if (meta.min !== undefined) list.push(meta.min);
  if (meta.max !== undefined) list.push(meta.max);
  if (!list.length) return { min: 0, max: 1 };
  let min = Math.min(...list);
  let max = Math.max(...list);
  if (max === min) {
    const pad = Math.abs(max) * 0.1 || 1;
    min -= pad;
    max += pad;
  } else {
    const pad = (max - min) * 0.12;
    min -= pad;
    max += pad;
  }
  return { min, max };
});

const yDigits = computed(() => {
  const span = range.value.max - range.value.min;
  if (!Number.isFinite(span) || span <= 0) return activeMeta.value.digits;
  if (span >= 100) return 0;
  if (span >= 10) return 1;
  return Math.min(activeMeta.value.digits, 3);
});

function formatValue(value: number | null): string {
  return value == null ? '—' : value.toFixed(activeMeta.value.digits);
}

const option = computed<EChartsOption>(() => {
  const meta = activeMeta.value;
  const unit = meta.unit ? ` ${meta.unit}` : '';
  const lines: Array<Record<string, unknown>> = [];
  if (meta.min !== undefined) {
    lines.push({
      yAxis: meta.min,
      label: {
        formatter: `最低 ${meta.min}${unit}`,
        position: 'insideEndTop',
        color: '#B5221B',
        fontSize: 16,
      },
      lineStyle: { color: '#D93B30', type: 'dashed', width: 1.2, opacity: 0.8 },
    });
  }
  if (meta.max !== undefined) {
    lines.push({
      yAxis: meta.max,
      label: {
        formatter: `最高 ${meta.max}${unit}`,
        position: 'insideEndTop',
        color: '#0A6ED1',
        fontSize: 16,
      },
      lineStyle: { color: '#0A4F8A', type: 'dashed', width: 1.2, opacity: 0.8 },
    });
  }

  return {
    animation: false,
    grid: { left: 2, right: 12, top: 14, bottom: 2, containLabel: true },
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'line', lineStyle: { color: meta.color, opacity: 0.5 } },
      formatter: (params: unknown) => {
        const list = params as Array<{ dataIndex: number }>;
        const index = list?.[0]?.dataIndex;
        if (index === undefined) return '';
        const point = points.value[index];
        if (!point) return '';
        const standard = meta.min !== undefined && meta.max !== undefined
          ? `<br/>标准 ${meta.min}~${meta.max}${unit}`
          : meta.min !== undefined
            ? `<br/>标准 ≥${meta.min}${unit}`
            : meta.max !== undefined
              ? `<br/>标准 ≤${meta.max}${unit}`
              : '';
        return `${formatTime(point.time)}<br/>${meta.label} ${formatValue(point.value)}${unit}${standard}`;
      },
    },
    xAxis: {
      type: 'category',
      boundaryGap: false,
      data: points.value.map(point => formatTime(point.time)),
      axisLine: { lineStyle: { color: 'var(--line)', opacity: 0.6 } },
      axisTick: { show: false },
      axisLabel: { fontSize: 16, color: 'var(--sub)', hideOverlap: true, margin: 6 },
    },
    yAxis: {
      type: 'value',
      min: range.value.min,
      max: range.value.max,
      splitNumber: 3,
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: {
        fontSize: 16,
        color: 'var(--sub)',
        formatter: (value: number) => value.toFixed(yDigits.value),
      },
      splitLine: { lineStyle: { color: 'var(--line)', opacity: 0.45, type: 'dashed' } },
    },
    series: [{
      type: 'line',
      name: meta.label,
      data: values.value,
      showSymbol: points.value.length <= MAX_DOTS,
      symbol: 'circle',
      symbolSize: 3.5,
      connectNulls: false,
      lineStyle: { width: 1.9, color: meta.color },
      itemStyle: { color: meta.color },
      emphasis: { scale: 1.4 },
      markLine: {
        silent: true,
        symbol: 'none',
        animation: false,
        data: lines,
      },
    }],
  } as EChartsOption;
});
</script>

<style scoped>
.wqc {
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
  padding: 4px 6px 5px;
  border: 1px solid #8fc7e866;
  border-radius: 6px;
  background: color-mix(in srgb, var(--edge) 88%, transparent);
}
.wqc-chart {
  flex: 1 1 0;
  min-height: 0;
}
.wqc-legend {
  flex: none;
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  margin-top: 4px;
  padding-top: 3px;
  border-top: 1px dashed #8fc7e866;
}
.wqc-legend button {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  border: 1px solid #8fc7e8;
  border-radius: 3px;
  background: #ffffffcc;
  color: var(--sub);
  font-family: inherit;
  font-size: 10.5px;
  line-height: 17px;
  padding: 0 5px;
  cursor: pointer;
}
.wqc-legend button i {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  flex: none;
}
.wqc-legend button.on {
  border-color: #2e86d8;
  background: #eaf6ff;
  color: var(--brand);
  font-weight: 700;
}
:global(body.dark) .wqc {
  background: #0a2a52aa;
  border-color: #1b5a93;
}
:global(body.dark) .wqc-legend button {
  background: #0a2a52cc;
  border-color: #1b5a93;
  color: #bfe7ff;
}
:global(body.dark) .wqc-legend button.on {
  background: #12508b;
  border-color: #7fdbff;
  color: #ffffff;
}
</style>
