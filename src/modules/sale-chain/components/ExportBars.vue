<template>
  <div class="cp-bars">
    <BaseChart :option="option" :empty="countries.length === 0" empty-text="暂无出口国家数据" />
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { EChartsOption } from 'echarts'
import BaseChart from '@/components/charts/BaseChart.vue'
import type { ExportCountry } from '../types'

const props = defineProps<{
  countries: ExportCountry[]
}>()

/** 跟随系统蓝：浅色浅蓝→主蓝，暗色亮蓝→深蓝 */
const BLUE = {
  light: { top: '#9CCBEA', mid: '#2E86D8', deep: '#1B63A8', side: '#1F5E97', bottom: '#174C7A', cap: '#CFE8FA' },
  dark: { top: '#4FC3F7', mid: '#2E9BD8', deep: '#1565A8', side: '#0F4C7E', bottom: '#0C3A61', cap: '#7FD8FF' },
}

const bars = computed(() => {
  const total = props.countries.reduce((sum, item) => sum + item.tons, 0) || 1
  return props.countries.map(item => ({
    country: item.country,
    tons: item.tons,
    percent: ((item.tons / total) * 100).toFixed(2),
  }))
})

const option = computed<EChartsOption>(() => {
  const dark = typeof document !== 'undefined' && document.body.classList.contains('dark')
  const titleColor = dark ? '#EAF7FF' : '#0A4F8A'
  const subColor = dark ? '#8FBEE4' : '#4B83B4'
  const axisColor = dark ? '#1B5A93' : '#8FC7E8'
  const gridColor = dark ? '#2A6A9F' : '#8FC7E8'
  const pal = dark ? BLUE.dark : BLUE.light
  const maxTons = Math.ceil(Math.max(...bars.value.map(row => row.tons), 1) * 1.34)
  const totalTons = bars.value.reduce((sum, row) => sum + row.tons, 0)
  const avgTons = bars.value.length ? totalTons / bars.value.length : 0

  return {
    grid: { left: 2, right: 8, top: 20, bottom: 2, containLabel: true },
    tooltip: {
      trigger: 'axis',
      axisPointer: {
        type: 'shadow',
        shadowStyle: { color: dark ? 'rgba(79,195,247,0.10)' : 'rgba(46,134,216,0.08)' },
      },
      formatter: (params: unknown) => {
        const list = params as Array<{ dataIndex: number }>
        const row = bars.value[list?.[0]?.dataIndex ?? -1]
        if (!row) return ''
        return `${row.country}<br/>出口量 ${row.tons} 吨 · 占比 ${row.percent}%`
      },
    },
    xAxis: {
      type: 'category',
      data: bars.value.map(row => row.country),
      axisLine: { lineStyle: { color: axisColor, opacity: 0.7 } },
      axisTick: { show: false },
      axisLabel: { interval: 0, margin: 8, fontSize: 14.5, color: titleColor },
    },
    yAxis: {
      type: 'value',
      max: maxTons,
      splitNumber: 4,
      name: '吨',
      nameGap: 7,
      nameTextStyle: { fontSize: 13, color: subColor, align: 'left' },
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: { fontSize: 13.5, color: subColor },
      splitLine: { lineStyle: { color: gridColor, opacity: dark ? 0.5 : 0.42, type: 'dashed' } },
    },
    series: [{
      type: 'custom',
      encode: { x: 0, y: 1 },
      data: bars.value.map((row, index) => [index, row.tons, row.percent]),
      /** 平均销量基准线，图内显示，不额外占高度 */
      markLine: {
        silent: true,
        symbol: 'none',
        lineStyle: {
          color: dark ? '#7FD8FF' : '#2E86D8',
          type: 'dashed',
          width: 1,
          opacity: dark ? 0.55 : 0.5,
        },
        label: {
          show: true,
          position: 'insideEndTop',
          formatter: `均值 ${avgTons.toFixed(1)} 吨`,
          fontSize: 11,
          color: subColor,
          backgroundColor: dark ? '#0A2A52cc' : '#FFFFFFcc',
          padding: [2, 4],
          borderRadius: 3,
        },
        data: [{ yAxis: avgTons }],
      },
      renderItem: (_params: any, api: any) => {
        const index = api.value(0) as number
        const tons = api.value(1) as number
        const percent = api.value(2) as string
        const row = bars.value[index]
        if (!row) return null

        const base = api.coord([index, 0])
        const top = api.coord([index, tons])
        const band = api.size([1, 0])[0] as number
        const bw = Math.min(band * 0.34, 28)
        const dx = bw * 0.32
        const dy = dx * 0.55
        const left = base[0] - bw / 2
        const right = base[0] + bw / 2
        const y0 = base[1]
        const y1 = top[1]

        const front = pal.top
        const side = pal.side
        const bottom = pal.bottom
        const topFace = pal.cap

        return {
          type: 'group',
          children: [
            {
              type: 'polygon',
              shape: { points: [[left, y0], [left + dx, y0 - dy], [right + dx, y0 - dy], [right, y0]] },
              style: { fill: bottom },
            },
            {
              type: 'polygon',
              shape: { points: [[left, y0], [right, y0], [right, y1], [left, y1]] },
              style: {
                fill: {
                  type: 'linear',
                  x: 0,
                  y: 0,
                  x2: 0,
                  y2: 1,
                  colorStops: [
                    { offset: 0, color: front },
                    { offset: 0.55, color: pal.mid },
                    { offset: 1, color: pal.deep },
                  ],
                },
              },
            },
            {
              type: 'polygon',
              shape: { points: [[right, y0], [right + dx, y0 - dy], [right + dx, y1 - dy], [right, y1]] },
              style: { fill: side },
            },
            {
              type: 'polygon',
              shape: { points: [[left, y1], [left + dx, y1 - dy], [right + dx, y1 - dy], [right, y1]] },
              style: {
                fill: topFace,
                stroke: dark ? 'rgba(191,233,255,0.45)' : 'rgba(255,255,255,0.55)',
                lineWidth: 0.6,
              },
            },
            {
              type: 'text',
              x: base[0] + dx * 0.5,
              y: y1 - dy - 4,
              style: {
                text: `{t|${tons} 吨}\n{p|${percent}%}`,
                rich: {
                  t: { fill: titleColor, font: '14px Bebas, "Microsoft YaHei", sans-serif', lineHeight: 16 },
                  p: { fill: subColor, font: '13px Bebas, "Microsoft YaHei", sans-serif', lineHeight: 15 },
                },
                align: 'center',
                verticalAlign: 'bottom',
              },
            },
          ],
        }
      },
    }],
  }
})
</script>

<style scoped>
.cp-bars {
  display: flex;
  height: 100%;
  min-height: 120px;
  padding: 2px 4px 4px;
}
.cp-bars > :deep(*) {
  flex: 1 1 auto;
  width: 100%;
  min-height: 0;
}
</style>
