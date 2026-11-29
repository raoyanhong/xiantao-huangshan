<template>
  <div class="cp-topic-list">
    <div v-for="(item, index) in warnings" :key="index" class="cp-topic-warn">
      <img :src="WARNING_ICONS[item.icon]" alt="" />
      <div class="tx">
        <b :title="item.title">{{ item.title }}</b>
        <span>{{ item.time }}</span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { WARNING_ICONS } from '../assets'
import type { MarketWarning } from '../types'

defineProps<{ warnings: MarketWarning[] }>()
</script>
