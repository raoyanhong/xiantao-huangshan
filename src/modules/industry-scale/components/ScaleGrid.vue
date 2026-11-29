<template>
  <div class="scale-grid">
    <div v-for="stat in scales" :key="stat.key">
      <ScaleIcon :name="stat.key" />
      <span>{{ stat.label }}</span>
      <b>{{ stat.value }}<small>{{ stat.unit }}</small></b>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { ScaleStat } from '../types'
import ScaleIcon from './ScaleIcon.vue'

defineProps<{
  scales: ScaleStat[]
}>()
</script>
