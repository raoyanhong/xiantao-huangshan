<template>
  <div class="rpie">
    <div class="rpie-chart">
      <BaseChart :option="option" :empty="regions.length === 0" empty-text="暂无区域数据" />
    </div>
    <div class="rpie-legend">
      <div v-for="region in regions" :key="region.name" class="rpie-lg">
        <i :style="{ background: region.color }" />
        <span :title="region.name">{{ region.name }}</span>
        <b>{{ region.percent.toFixed(1) }}%</b>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { EChartsOption } from 'echarts'
import BaseChart from '@/components/charts/BaseChart.vue'
import type { ProcessRegion } from '../types'

const props = defineProps<{
  regions: ProcessRegion[]
}>()

const option = computed<EChartsOption>(() => ({
  tooltip: {
    trigger: 'item',
    formatter: (params: unknown) => {
      const point = params as { dataIndex: number }
      const region = props.regions[point.dataIndex]
      if (!region) return ''
      return `${region.name}<br/>占全部销售 ${region.percent.toFixed(1)}%`
    },
  },
  title: {
    text: String(props.regions.length),
    subtext: '销售区域 / 个',
    left: 'center',
    top: '34%',
    itemGap: 1,
    textStyle: {
      fontFamily: 'Bebas, "Microsoft YaHei", sans-serif',
      fontSize: 22,
      fontWeight: 400,
      color: 'var(--brand)',
    },
    subtextStyle: { fontSize: 11.5, color: 'var(--sub)' },
  },
  series: [{
    type: 'pie',
    radius: ['42%', '72%'],
    center: ['50%', '48%'],
    padAngle: 1.4,
    itemStyle: { borderRadius: 2 },
    label: { show: false },
    labelLine: { show: false },
    emphasis: { scale: true, scaleSize: 4 },
    data: props.regions.map(region => ({
      name: region.name,
      value: region.percent,
      itemStyle: { color: region.color },
    })),
  }],
}))
</script>

<style scoped>
/* 图例改为 4 列 × 3 行等宽网格，数据多时也保持列对齐 */
.rpie {
  display: flex;
  flex-direction: column;
  gap: 4px;
  height: 256px;
  min-height: 0;
}
.rpie-chart {
  flex: 1 1 auto;
  min-height: 0;
}
.rpie-legend {
  display: grid;
  flex: none;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 7px 8px;
  padding: 0 3px;
}
.rpie-lg {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  font-size: 12px;
  line-height: 16px;
  color: var(--ink);
}
.rpie-lg i {
  flex: none;
  width: 7px;
  height: 7px;
  border-radius: 2px;
}
.rpie-lg span {
  flex: 1 1 auto;
  min-width: 0;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.rpie-lg b {
  flex: none;
  margin-left: 6px;
  font-family: Bebas, "Microsoft YaHei", sans-serif;
  font-size: 12.5px;
  font-weight: 400;
  color: var(--brand);
  font-variant-numeric: tabular-nums;
}
</style>
