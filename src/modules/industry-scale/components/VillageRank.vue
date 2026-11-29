<template>
  <div class="rank-title">
    <span>{{ dimension }} TOP10 户数</span><em>{{ subtitle }}</em>
  </div>
  <div class="village-rank">
    <div v-for="(row, index) in items.slice(0, 10)" :key="row.village" class="vr">
      <span class="no">{{ index + 1 }}</span>
      <span class="nm" :title="row.village">{{ row.village }}</span>
      <span class="bar"><i :style="{ width: barWidth(row.households) }" /></span>
      <span class="v">{{ row.households.toLocaleString('en-US') }}</span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { VillageRankItem } from '../types'

const props = defineProps<{
  items: VillageRankItem[]
  total: number
  dimension?: string
}>()

const subtitle = computed(() => `按会员户数 · 共 ${props.total} 个${props.dimension || '村组'}`)

function barWidth(households: number) {
  const max = props.items[0]?.households || 1
  return `${((households / max) * 100).toFixed(1)}%`
}
</script>
