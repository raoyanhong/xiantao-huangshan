<template>
  <div class="cp-analysis">
    <StatStrip :items="analysis.stats" />
    <BlockTitle class="topic-block-title" title="市场销售排行TOP 3" />
    <div class="cp-topic-rank">
      <div v-for="(row, index) in analysis.rank" :key="row.badge" class="cp-topic-rank-row">
        <div class="cp-topic-rank-head">
          <span class="badge" :class="`rank-${index + 1}`">{{ row.badge }}</span>
          <span class="nm">{{ row.name }}</span>
          <span class="vl">{{ row.value }}<small>{{ row.unit }}</small></span>
        </div>
        <div class="cp-topic-rank-bar"><i :style="{ width: `${row.percent}%` }" /></div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import StatStrip from '@/components/data-widgets/StatStrip.vue'
import BlockTitle from '@/components/panel/BlockTitle.vue'
import type { MarketAnalysis } from '../types'

defineProps<{ analysis: MarketAnalysis }>()
</script>

<style scoped>
.cp-analysis {
  display: flex;
  flex-direction: column;
  gap: 8px;
  height: 100%;
  min-height: 0;
}
</style>
