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
  /** 第二条对比曲线颜色 */
  compareColor?: string
  /** 第二条对比曲线是否虚线 */
  compareDashed?: boolean
  /** Y 轴刻度下限 */
  min?: number
  /** 将下限刻度显示为 0（用于 Figma 0, 15, 20, 25, 30 非等距起步刻度） */
  zeroAtMin?: boolean
  /** 坐标轴与图例字号 */
  axisFontSize?: number
  /** 按绘图区宽度和文字长度自动间隔显示横轴标签 */
  autoSpaceLabels?: boolean
  /** 图例在顶部还是底部 */
  legendPosition?: 'top' | 'bottom'
}>(), {
  color: '#2371F7',
  min: 0,
  max: 40,
  interval: 10,
  zeroAtMin: false,
  legend: () => [],
  compareColor: '#00A399',
  compareDashed: true,
  axisFontSize: 12,
  legendPosition: 'top',
})

const option = computed<EChartsOption>(() => {
  const bottom = props.legendPosition === 'bottom' ? 24 : 8
  const top = props.legend.length && props.legendPosition === 'top' ? 24 : 18
  const series: EChartsOption['series'] = [{
    type: 'line',
    name: props.legend[0] ?? '数值',
    data: props.values,
    smooth: true,
    showSymbol: true,
    symbol: 'circle',
    symbolSize: 7,
    lineStyle: { width: 2, color: props.color },
    itemStyle: { color: '#fff', borderColor: props.color, borderWidth: 2 },
    areaStyle: {
      color: {
        type: 'linear', x: 0, y: 0, x2: 0, y2: 1,
        colorStops: [
          { offset: 0, color: `${props.color}55` },
          { offset: 1, color: `${props.color}08` },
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
      lineStyle: {
        width: 1.8,
        color: props.compareColor,
        type: props.compareDashed ? 'dashed' : 'solid',
      },
      itemStyle: { color: '#fff', borderColor: props.compareColor, borderWidth: 1.8 },
    })
  }
  return {
    grid: { left: 10, right: 14, top, bottom, containLabel: true },
    legend: props.legend.length ? {
      show: true,
      top: props.legendPosition === 'top' ? 0 : undefined,
      bottom: props.legendPosition === 'bottom' ? 0 : undefined,
      left: 'center',
      icon: 'circle',
      itemWidth: 8,
      itemHeight: 8,
      itemGap: 14,
      textStyle: { fontSize: props.axisFontSize, color: '#4A6890' },
      data: props.compare?.length && props.legend.length >= 2
        ? [props.legend[1], props.legend[0]]
        : props.legend,
    } : { show: false },
    tooltip: { trigger: 'axis' },
    xAxis: {
      type: 'category',
      boundaryGap: true,
      data: props.labels,
      axisLine: { lineStyle: { color: '#B7D4F0', opacity: 0.9 } },
      axisTick: { show: false },
      axisLabel: {
        fontSize: props.axisFontSize,
        color: '#4A6890',
        margin: 8,
        interval: props.autoSpaceLabels ? 'auto' : 0,
        hideOverlap: props.autoSpaceLabels,
      },
    },
    yAxis: {
      type: 'value',
      min: props.min,
      max: props.max,
      interval: props.interval,
      axisLine: { show: true, lineStyle: { color: '#B7D4F0', opacity: 0.9 } },
      axisTick: { show: false },
      axisLabel: {
        fontSize: props.axisFontSize,
        color: '#4A6890',
        margin: 8,
        formatter: (value: number) => (props.zeroAtMin && value === props.min ? '0' : String(value)),
      },
      splitLine: { lineStyle: { color: '#C7DFF5', opacity: 0.7, type: 'solid' } },
    },
    series,
  }
})
</script>
