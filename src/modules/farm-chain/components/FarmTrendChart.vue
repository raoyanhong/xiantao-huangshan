<template>
  <div class="farm-trend">
    <div class="farm-trend-legend" role="group" aria-label="监测指标切换">
      <button
        v-for="item in legend"
        :key="item.key"
        type="button"
        :class="{ on: item.key === activeKey }"
        :aria-pressed="item.key === activeKey"
        @click="emit('select', item.key)"
      >
        <span class="farm-trend-mark" :style="{ '--farm-mark': item.color }" />{{ item.label }}
      </button>
    </div>
    <div class="farm-trend-canvas">
      <BaseChart :option="option" :empty="isEmpty" empty-text="该时段暂无有效数据" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { EChartsOption } from 'echarts'
import BaseChart from '@/components/charts/BaseChart.vue'
import { FARM_COLORS, type FarmLegendItem } from '../designTokens'

export interface FarmTrendPoint {
  /** 已格式化的时间，如 11-26 9:30 */
  time: string
  value: number | null
}

const props = defineProps<{
  points: FarmTrendPoint[]
  legend: FarmLegendItem[]
  activeKey: string
  /** 当前指标的合格上下限：有值则画标准虚线（复用旧折线图 WaterQualityChart / TailWaterChart 口径） */
  standard?: { min?: number; max?: number; unit?: string }
}>()

const emit = defineEmits<{ select: [key: string] }>()

/** 设计稿为稀疏白点平滑曲线；真实分钟级数据等距抽样，不伪造数值 */
const MAX_POINTS = 7
const sampled = computed<FarmTrendPoint[]>(() => {
  const list = props.points
  if (list.length <= MAX_POINTS) return list
  const step = (list.length - 1) / (MAX_POINTS - 1)
  return Array.from({ length: MAX_POINTS }, (_, index) => list[Math.round(index * step)]!)
})

const values = computed(() => sampled.value.map(point => point.value))
const isEmpty = computed(() => values.value.every(value => value == null))

/** 标准上下限虚线：最低红、最高蓝，与旧版数据图一致 */
const standardLines = computed(() => {
  const limit = props.standard
  if (!limit) return []
  const unit = limit.unit ? ` ${limit.unit}` : ''
  const lines: Array<Record<string, unknown>> = []
  if (limit.min !== undefined) {
    lines.push({
      yAxis: limit.min,
      label: {
        formatter: `最低 ${limit.min}${unit}`,
        position: 'insideEndTop',
        color: '#B5221B',
        fontSize: 14,
      },
      lineStyle: { color: '#D93B30', type: 'dashed', width: 1.2, opacity: 0.8 },
    })
  }
  if (limit.max !== undefined) {
    lines.push({
      yAxis: limit.max,
      label: {
        formatter: `最高 ${limit.max}${unit}`,
        position: 'insideEndTop',
        color: '#0A6ED1',
        fontSize: 14,
      },
      lineStyle: { color: '#0A4F8A', type: 'dashed', width: 1.2, opacity: 0.8 },
    })
  }
  return lines
})

/** Y 轴固定 0 起；实测值与标准线都要落进轴范围，超过 8 后按 2 的整数倍扩展 */
const yMax = computed(() => {
  const list = values.value.filter((value): value is number => value != null)
  if (props.standard?.min !== undefined) list.push(props.standard.min)
  if (props.standard?.max !== undefined) list.push(props.standard.max)
  const max = Math.max(0, ...list)
  return max <= 8 ? 8 : Math.ceil(max / 2) * 2
})

/** 轴刻度间隔：默认 2；轴范围变大时放宽，避免刻度拥挤 */
const yInterval = computed(() => {
  if (yMax.value <= 8) return 2
  const steps = [2, 4, 5, 10, 20, 50, 100, 200]
  return steps.find(step => yMax.value / step <= 6) ?? Math.ceil(yMax.value / 6)
})

const option = computed<EChartsOption>(() => ({
  animation: false,
  grid: { left: 2, right: 0, top: 10, bottom: 2, containLabel: true },
  tooltip: {
    trigger: 'axis',
    formatter: (params: unknown) => {
      const list = params as Array<{ dataIndex: number }>
      const index = list?.[0]?.dataIndex
      const point = index === undefined ? undefined : sampled.value[index]
      if (!point) return ''
      const label = props.legend.find(item => item.key === props.activeKey)?.label ?? ''
      return `${point.time}<br/>${label} ${point.value == null ? '—' : point.value}`
    },
  },
  xAxis: {
    type: 'category',
    boundaryGap: false,
    data: sampled.value.map(point => point.time),
    axisLine: { lineStyle: { color: FARM_COLORS.line } },
    axisTick: { show: false },
    axisLabel: { fontSize: 16, color: FARM_COLORS.sub, hideOverlap: true, margin: 8 },
  },
  yAxis: {
    type: 'value',
    min: 0,
    max: yMax.value,
    interval: yInterval.value,
    axisLine: { show: true, lineStyle: { color: FARM_COLORS.line } },
    axisTick: { show: false },
    axisLabel: { fontSize: 16, color: FARM_COLORS.sub },
    splitLine: { lineStyle: { color: '#BFDFFF', width: 1, type: 'solid' } },
  },
  series: [{
    type: 'line',
    smooth: 0.45,
    data: values.value,
    showSymbol: true,
    symbol: 'circle',
    symbolSize: 9,
    connectNulls: false,
    itemStyle: { color: '#FFFFFF', borderColor: FARM_COLORS.chartLine, borderWidth: 2 },
    lineStyle: { color: FARM_COLORS.chartLine, width: 2.5 },
    areaStyle: {
      color: {
        type: 'linear', x: 0, y: 0, x2: 0, y2: 1,
        colorStops: [
          { offset: 0, color: 'rgba(46,155,240,0.36)' },
          { offset: 1, color: 'rgba(46,155,240,0.02)' },
        ],
      },
    },
    emphasis: { scale: 1.2 },
    markLine: {
      silent: true,
      symbol: 'none',
      animation: false,
      data: standardLines.value,
    },
  }],
}) as EChartsOption)
</script>

<style scoped>
.farm-trend {
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
  padding: 10px;
  border-radius: 4px;
  background: linear-gradient(91.86deg, rgba(254, 254, 255, 0.88) -10.11%, rgba(220, 238, 255, 0.78) 107.13%);
}
.farm-trend-legend {
  flex: none;
  display: flex;
  align-items: center;
  justify-content: space-around;
  flex-wrap: wrap;
  gap: 4px;
  padding-bottom: 6px;
  border-bottom: 1px solid #8fc7e844;
}
.farm-trend-legend button {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  border: 0;
  background: transparent;
  padding: 0;
  font-family: inherit;
  font-size: 16px;
  line-height: 22px;
  color: #6f90ad;
  cursor: pointer;
  white-space: nowrap;
}
.farm-trend-legend button.on {
  color: #164387;
  font-weight: 700;
}
.farm-trend-mark {
  position: relative;
  flex: none;
  display: inline-block;
  width: 22px;
  height: 2px;
  background: var(--farm-mark);
}
.farm-trend-mark::after {
  content: '';
  position: absolute;
  left: 50%;
  top: 50%;
  width: 8px;
  height: 8px;
  box-sizing: border-box;
  border: 2px solid var(--farm-mark);
  border-radius: 50%;
  background: #fff;
  transform: translate(-50%, -50%);
}
.farm-trend-canvas {
  flex: 1 1 auto;
  min-height: 0;
}
body.dark .farm-trend {
  background: #0a2a52aa;
  border-color: #1b5a93;
}
body.dark .farm-trend-legend button {
  color: #8fbee4;
}
body.dark .farm-trend-legend button.on {
  color: #d8ecff;
}
</style>
