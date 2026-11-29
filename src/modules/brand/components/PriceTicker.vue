<template>
  <div class="cp-tickwrap">
    <div class="cp-tick">
      <div v-for="(item, index) in doubled" :key="index" class="cp-tk">
        <div class="h">
          <span class="sp" :class="item.specKey">规格·{{ item.spec }}</span>
          <span class="mk" :title="item.marketFull">{{ item.market }}</span>
        </div>
        <div class="p">
          <b>{{ item.price.toFixed(2) }}</b>
          <em :class="trendClass(item.changePct)">{{ changeText(item.changePct) }}</em>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { PriceTickerItem } from '../types'

const props = defineProps<{
  items: PriceTickerItem[]
}>()

const doubled = computed(() => [...props.items, ...props.items])

function trendClass(changePct: number) {
  if (changePct > 0.001) return 'up'
  if (changePct < -0.001) return 'dn'
  return 'z'
}

function changeText(changePct: number) {
  if (changePct > 0.001) return `▲${changePct.toFixed(1)}%`
  if (changePct < -0.001) return `▼${Math.abs(changePct).toFixed(1)}%`
  return '—'
}
</script>
