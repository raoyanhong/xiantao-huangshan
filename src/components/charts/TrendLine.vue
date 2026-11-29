<template>
  <div class="cp-topic-chart">
    <BaseChart :option="option" />
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { EChartsOption } from 'echarts'
import BaseChart from './BaseChart.vue'

const props = withDefaults(defineProps<{
  labels: string[]
  values: number[]
  /** 折线与面积主色 */
  color?: string
  /** Y 轴刻度上限 */
  max?: number
  /** Y 轴刻度间隔 */
  interval?: number
  /** 是否显示图例（两条曲线时用） */
  legend?: string[]
  /** 第二条对比曲线 */
  compare?: number[]
  /** 图例在顶部还是底部 */
  legendPosition?: 'top' | 'bottom'
}>(), {
  color: '#2E86D8',
  max: 40,
  interval: 10,
  legend: () => [],
  legendPosition: 'top',
})

const option = computed<EChartsOption>(() => {
  const bottom = props.legendPosition === 'bottom' ? 26 : 2
  const top = props.legendPosition === 'top' ? 24 : 10
  const series: EChartsOption['series'] = [{
    type: 'line',
    name: props.legend[0] ?? '数值',
    data: props.values,
    smooth: true,
    showSymbol: true,
    symbol: 'circle',
    symbolSize: 6,
    lineStyle: { width: 2, color: props.color },
    itemStyle: { color: '#fff', borderColor: props.color, borderWidth: 2 },
    areaStyle: {
      color: {
        type: 'linear', x: 0, y: 0, x2: 0, y2: 1,
        colorStops: [
          { offset: 0, color: `${props.color}66` },
          { offset: 1, color: `${props.color}0D` },
        ],
      },
    },
  }]
  if (props.compare?.length) {
    series.push({
      type: 'line',
      name: props.legend[1] ?? '对比',
      data: props.compare,
      smooth: true,
      showSymbol: true,
      symbol: 'circle',
      symbolSize: 5,
      lineStyle: { width: 2, color: '#00A399', type: 'dashed' },
      itemStyle: { color: '#fff', borderColor: '#00A399', borderWidth: 2 },
    })
  }
  return {
    grid: { left: 2, right: 10, top, bottom, containLabel: true },
    legend: props.legend.length ? {
      show: true,
      top: props.legendPosition === 'top' ? 0 : undefined,
      bottom: props.legendPosition === 'bottom' ? 0 : undefined,
      itemWidth: 12,
      itemHeight: 8,
      itemGap: 12,
      textStyle: { fontSize: 16, color: 'var(--sub)' },
      data: props.legend,
    } : { show: false },
    tooltip: { trigger: 'axis' },
    xAxis: {
      type: 'category',
      boundaryGap: false,
      data: props.labels,
      axisLine: { lineStyle: { color: 'var(--line)', opacity: 0.7 } },
      axisTick: { show: false },
      axisLabel: { fontSize: 16, color: 'var(--sub)', margin: 4, interval: 0 },
    },
    yAxis: {
      type: 'value',
      min: 0,
      max: props.max,
      interval: props.interval,
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: { fontSize: 16, color: 'var(--sub)', margin: 4 },
      splitLine: { lineStyle: { color: 'var(--line)', opacity: 0.55, type: 'dashed' } },
    },
    series,
  }
})
</script>
