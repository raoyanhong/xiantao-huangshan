<template>
  <div class="cp-inspection">
    <StatStrip :items="item.stats" />
    <TrendLine
      :labels="item.labels"
      :values="item.values"
      :compare="item.compare"
      color="#2371F7"
      compare-color="#FF4F52"
      :compare-dashed="false"
      :legend="['合格', '不合规']"
      :max="yScale.max"
      :interval="yScale.interval"
      :axis-font-size="13.5"
      auto-space-labels
      legend-position="top"
    />
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import StatStrip from '@/components/data-widgets/StatStrip.vue'
import TrendLine from '@/components/charts/TrendLine.vue'
import type { InspectionOverview } from '../types'

const props = defineProps<{ item: InspectionOverview }>()

/** 动态计算 Y 轴上限与 4 等分刻度：兼容 Figma 基线（0~80）及任意真实接口量级 */
const yScale = computed(() => {
  const all = [...(props.item.values || []), ...(props.item.compare || [])]
  const peak = all.length ? Math.max(...all, 0) : 0
  if (peak <= 0) return { max: 8, interval: 2 }
  if (peak <= 80 && peak >= 20) return { max: 80, interval: 20 }
  const rawStep = peak / 4
  const magnitude = 10 ** Math.floor(Math.log10(rawStep))
  const norm = rawStep / magnitude
  const niceNorm = norm <= 1 ? 1 : norm <= 2 ? 2 : norm <= 2.5 ? 2.5 : norm <= 5 ? 5 : 10
  const interval = Math.max(1, Math.ceil(niceNorm * magnitude))
  return { max: interval * 4, interval }
})
</script>

<style scoped>
.cp-inspection {
  display: flex;
  flex-direction: column;
  gap: 6px;
  height: 100%;
  min-height: 0;
}
</style>
