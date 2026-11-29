<template>
  <div class="twc">
    <div class="twc-chart">
      <BaseChart :option="option" :empty="isEmpty" empty-text="该时段暂无有效数据" />
    </div>

    <div class="twc-legend">
      <button
        v-for="metric in TAIL_METRICS"
        :key="metric.key"
        type="button"
        :class="{ on: metric.key === props.metric, off: metric.key !== props.metric }"
        @click="emit('select', metric.key)"
      >
        <i :style="{ background: metric.color }" />{{ metric.label }}
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { EChartsOption } from 'echarts'
import BaseChart from '@/components/charts/BaseChart.vue'
import { TAIL_METRICS, type TailHistoryRow, type TailMetricKey } from '@/api/iot-tailwater'

const props = defineProps<{
  rows: TailHistoryRow[]
  metric: TailMetricKey
}>()

const emit = defineEmits<{
  select: [key: TailMetricKey]
}>()

/** 最多渲染的点数，避免 7×24 分钟级数据把画布撑爆 */
const MAX_RENDER_POINTS = 360
/** 点数超过该值时不显示数据点 */
const MAX_DOTS = 120

const activeMeta = computed(() => TAIL_METRICS.find(metric => metric.key === props.metric) ?? TAIL_METRICS[0]!)

/** 等间隔抽稀，保留首尾，保证长区间也能快速渲染 */
const sampled = computed(() => {
  const rows = props.rows
  const step = Math.max(1, Math.ceil(rows.length / MAX_RENDER_POINTS))
  return rows.filter((_, index) => index % step === 0 || index === rows.length - 1)
})

const values = computed(() => sampled.value.map(row => row.values[props.metric]))

const isEmpty = computed(() => values.value.every(value => value == null))

/** 上下各留一段留白，避免折线贴边 */
const range = computed(() => {
  const list = values.value.filter((value): value is number => value != null)
  // 标准虚线也要落在可视区间内，否则图上看不到
  if (activeMeta.value.standardMin !== undefined) list.push(activeMeta.value.standardMin)
  if (activeMeta.value.standardMax !== undefined) list.push(activeMeta.value.standardMax)
  if (!list.length) return { min: 0, max: 1 }
  let min = Math.min(...list)
  let max = Math.max(...list)
  if (max === min) {
    const pad = Math.abs(max) * 0.1 || 1
    min -= pad
    max += pad
  } else {
    const pad = (max - min) * 0.12
    min -= pad
    max += pad
  }
  return { min, max }
})

/** 按数值跨度决定 Y 轴小数位，避免刻度标签过长互相挤压 */
const yDigits = computed(() => {
  const span = range.value.max - range.value.min
  if (!Number.isFinite(span) || span <= 0) return activeMeta.value.digits
  if (span >= 100) return 0
  if (span >= 10) return 1
  return Math.min(activeMeta.value.digits, 2)
})

function formatValue(value: number | null): string {
  if (value == null) return '—'
  return value.toFixed(activeMeta.value.digits)
}

const option = computed<EChartsOption>(() => {
  const meta = activeMeta.value
  const times = sampled.value.map(row => row.time.slice(5, 16))
  const showSymbol = sampled.value.length <= MAX_DOTS
  const unit = meta.unit ? ` ${meta.unit}` : ''
  const standardLines: Array<Record<string, unknown>> = []
  if (meta.standardMin !== undefined) {
    standardLines.push({
      yAxis: meta.standardMin,
      label: { formatter: `最低 ${meta.standardMin}${unit}`, position: 'insideEndTop', color: '#B5221B', fontSize: 16 },
      lineStyle: { color: '#D93B30', type: 'dashed', width: 1.2, opacity: 0.8 },
    })
  }
  if (meta.standardMax !== undefined) {
    standardLines.push({
      yAxis: meta.standardMax,
      label: { formatter: `最高 ${meta.standardMax}${unit}`, position: 'insideEndTop', color: '#0A6ED1', fontSize: 16 },
      lineStyle: { color: '#0A4F8A', type: 'dashed', width: 1.2, opacity: 0.8 },
    })
  }
  return {
    animation: false,
    grid: { left: 2, right: 10, top: 10, bottom: 2, containLabel: true },
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'line', lineStyle: { color: meta.color, opacity: 0.5 } },
      formatter: (params: unknown) => {
        const list = params as Array<{ dataIndex: number; value: number | null }>
        const point = list?.[0]
        if (!point) return ''
        const row = sampled.value[point.dataIndex]
        const unit = meta.unit ? ` ${meta.unit}` : ''
        const standard = meta.standardMin !== undefined && meta.standardMax !== undefined
          ? `<br/>标准 ${meta.standardMin}~${meta.standardMax}${unit}`
          : meta.standardMin !== undefined
            ? `<br/>标准 ≥${meta.standardMin}${unit}`
            : meta.standardMax !== undefined
              ? `<br/>标准 ≤${meta.standardMax}${unit}`
              : ''
        return `${row?.time.slice(5, 16) ?? ''}<br/>${meta.label} ${formatValue(row?.values[props.metric] ?? null)}${unit}${standard}`
      },
    },
    xAxis: {
      type: 'category',
      boundaryGap: false,
      data: times,
      axisLine: { lineStyle: { color: 'var(--line)', opacity: 0.6 } },
      axisTick: { show: false },
      axisLabel: {
        fontSize: 16,
        color: 'var(--sub)',
        hideOverlap: true,
        margin: 6,
      },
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
      splitLine: {
        lineStyle: { color: 'var(--line)', opacity: 0.45, type: 'dashed' },
      },
    },
    series: [{
      type: 'line',
      name: meta.label,
      data: values.value,
      showSymbol,
      symbol: 'circle',
      symbolSize: 3.5,
      connectNulls: false,
      lineStyle: { width: 1.9, color: meta.color },
      itemStyle: { color: meta.color },
      emphasis: { scale: 1.4 },
      markLine: standardLines.length
        ? { silent: true, symbol: 'none', animation: false, data: standardLines }
        : undefined,
    }],
  }
})
</script>

<style scoped>
.twc {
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
.twc-chart {
  flex: 1 1 0;
  min-height: 0;
}
.twc-legend {
  flex: none;
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  margin-top: 4px;
  padding-top: 3px;
  border-top: 1px dashed #8fc7e866;
}
.twc-legend button {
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
  transition: opacity 0.15s, background 0.15s;
}
.twc-legend button i {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  flex: none;
}
.twc-legend button.on {
  border-color: #2e86d8;
  background: #eaf6ff;
  color: var(--brand);
  font-weight: 700;
}
.twc-legend button.off {
  opacity: 0.45;
}
.twc-legend button.off:hover {
  opacity: 0.8;
}
:global(body.dark) .twc {
  background: #0a2a52aa;
  border-color: #1b5a93;
}
:global(body.dark) .twc-legend button {
  background: #0a2a52cc;
  border-color: #1b5a93;
  color: #bfe7ff;
}
:global(body.dark) .twc-legend button.on {
  background: #12508b;
  border-color: #7fdbff;
  color: #ffffff;
}
</style>
