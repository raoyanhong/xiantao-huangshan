<template>
  <div class="cp-inspection">
    <StatStrip :items="item.stats" />
    <TrendLine
      :labels="item.labels"
      :values="item.values"
      :compare="item.compare"
      :legend="['不合规', '合格']"
      :max="100"
      :interval="20"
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
  gap: 8px;
  height: 100%;
  min-height: 0;
}
</style>
