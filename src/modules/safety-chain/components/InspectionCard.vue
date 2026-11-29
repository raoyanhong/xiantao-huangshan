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
      :max="80"
      :interval="20"
      :axis-font-size="13.5"
      legend-position="top"
    />
  </div>
</template>

<script setup lang="ts">
import StatStrip from '@/components/data-widgets/StatStrip.vue'
import TrendLine from '@/components/charts/TrendLine.vue'
import type { InspectionOverview } from '../types'

defineProps<{ item: InspectionOverview }>()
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
