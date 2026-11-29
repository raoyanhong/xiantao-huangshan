<template>
  <div class="cp-seed-charts">
    <div v-for="metric in SENSOR_METRICS" :key="metric.key" class="cp-seed-chart">
      <div class="cp-seed-chart-head">
        <span class="cp-seed-chart-name">
          <i :style="{ background: metric.color }" />{{ metric.label }}
        </span>
        <b>
          {{ latest(metric.key) }}
          <small v-if="metric.unit">{{ metric.unit }}</small>
        </b>
      </div>
      <div class="cp-seed-chart-canvas">
        <BaseChart :option="options[metric.key]" />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { EChartsOption } from 'echarts'
import BaseChart from '@/components/charts/BaseChart.vue'
import {
  SENSOR_METRICS,
  type SensorKey,
  type SensorMetricMeta,
  type SensorSample,
} from '../sensors'

const props = defineProps<{
  samples: SensorSample[]
}>()

const times = computed(() => props.samples.map(sample => sample.time.slice(11, 16)))
const lastSample = computed(() => props.samples[props.samples.length - 1])

function latest(key: SensorKey): string {
  const meta = SENSOR_METRICS.find(item => item.key === key)!
  const value = lastSample.value?.values[key]
  return value == null ? '—' : value.toFixed(meta.digits)
}

/** 根据当前指标的数据跨度留出上下留白，避免折线贴边 */
function valueRange(metric: SensorMetricMeta): { min: number; max: number } {
  const values = props.samples.map(sample => sample.values[metric.key])
  if (!values.length) return { min: 0, max: 1 }
  let min = Math.min(...values)
  let max = Math.max(...values)
  if (max === min) {
    const pad = Math.abs(max) * 0.1 || 1
    min -= pad
    max += pad
  } else {
    const pad = (max - min) * 0.18
    min -= pad
    max += pad
  }
  return { min, max }
}

function buildOption(metric: SensorMetricMeta, index: number): EChartsOption {
  // 2×2 小多图：仅底排显示时间刻度，避免四张图重复挤压
  const showTime = index >= 2
  const range = valueRange(metric)
  return {
    grid: { left: 0, right: 6, top: 4, bottom: showTime ? 2 : 6, containLabel: true },
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'line', lineStyle: { color: metric.color, opacity: 0.45 } },
      formatter: (params: unknown) => {
        const list = params as Array<{ dataIndex: number }>
        const point = list?.[0]
        if (!point) return ''
        const sample = props.samples[point.dataIndex]
        if (!sample) return ''
        const unit = metric.unit ? ` ${metric.unit}` : ''
        return `${sample.time.slice(5)}<br/>${metric.label} ${sample.values[metric.key].toFixed(metric.digits)}${unit}`
      },
    },
    xAxis: {
      type: 'category',
      boundaryGap: false,
      data: times.value,
      axisLine: { lineStyle: { color: 'var(--line)', opacity: 0.6 } },
      axisTick: { show: false },
      axisLabel: {
        show: showTime,
        fontSize: 10.5,
        color: 'var(--sub)',
        hideOverlap: true,
        margin: 4,
        interval: Math.max(0, Math.floor((props.samples.length - 1) / 2)),
      },
    },
    yAxis: {
      type: 'value',
      min: range.min,
      max: range.max,
      splitNumber: 2,
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: {
        fontSize: 10.5,
        color: 'var(--sub)',
        margin: 3,
        formatter: (value: number) => value.toFixed(metric.digits),
      },
      splitLine: {
        lineStyle: { color: 'var(--line)', opacity: 0.4, type: 'dashed' },
      },
    },
    series: [
      {
        type: 'line',
        name: metric.label,
        data: props.samples.map(sample => sample.values[metric.key]),
        showSymbol: false,
        smooth: 0.25,
        lineStyle: { width: 1.7, color: metric.color },
        itemStyle: { color: metric.color },
        emphasis: { focus: 'series' },
      },
    ],
  }
}

const options = computed<Record<SensorKey, EChartsOption>>(() => ({
  temp: buildOption(SENSOR_METRICS[0]!, 0),
  do: buildOption(SENSOR_METRICS[1]!, 1),
  ph: buildOption(SENSOR_METRICS[2]!, 2),
  nh3: buildOption(SENSOR_METRICS[3]!, 3),
}))
</script>

<style scoped>
.cp-seed-charts {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  grid-template-rows: repeat(2, minmax(0, 1fr));
  gap: 6px;
  height: 100%;
  min-height: 0;
}
.cp-seed-chart {
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  padding: 4px 6px 2px;
  background: #FFFFFFcc;
  border: 1px solid #8FC7E866;
  border-radius: 8px;
}
.cp-seed-chart-head {
  display: flex;
  flex: none;
  align-items: baseline;
  justify-content: space-between;
  gap: 4px;
  min-width: 0;
}
.cp-seed-chart-name {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  min-width: 0;
  color: var(--sub);
  font-size: 11.5px;
  line-height: 16px;
  white-space: nowrap;
}
.cp-seed-chart-name i {
  flex: none;
  width: 6px;
  height: 6px;
  border-radius: 50%;
}
.cp-seed-chart-head b {
  color: var(--brand);
  font-family: Bebas, "Microsoft YaHei";
  font-size: 17px;
  font-weight: 400;
  line-height: 18px;
  white-space: nowrap;
}
.cp-seed-chart-head b small {
  margin-left: 2px;
  color: var(--sub);
  font: 400 10px/12px "Microsoft YaHei";
}
.cp-seed-chart-canvas {
  flex: 1 1 0;
  min-height: 0;
}
:global(body.dark .cp-seed-chart) {
  background: linear-gradient(#0B2E57dd, #082646cc);
  border-color: #1B5A93;
}
:global(body.dark .cp-seed-chart-head b) {
  color: #D8ECFF;
}
:global(body.dark .cp-seed-chart-name),
:global(body.dark .cp-seed-chart-head b small) {
  color: #8FBEE4;
}
</style>
