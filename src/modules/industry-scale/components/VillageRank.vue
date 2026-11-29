<template>
  <BlockTitle class="village-rank-title">
    {{ dimension }} TOP10 户数
    <template #action><em>{{ subtitle }}</em></template>
  </BlockTitle>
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
import BlockTitle from '@/components/panel/BlockTitle.vue'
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

<style scoped>
.village-rank-title {
  --panel-block-title-margin: 6px 0 4px;
}
.village-rank-title em {
  overflow: hidden;
  font-size: 12.5px;
  font-style: normal;
  font-weight: 400;
  color: var(--gray);
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>

<style>
body.dark .village-rank-title em {
  color: #8fbee4;
}
</style>
