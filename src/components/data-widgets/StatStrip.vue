<template>
  <div class="cp-topic-stats">
    <div
      v-for="item in items"
      :key="item.label"
      class="cp-topic-stat"
      :class="item.tone ? `tone-${item.tone}` : ''"
    >
      <span>{{ item.label }}</span>
      <b>{{ item.value }}<small v-if="item.unit">{{ item.unit }}</small></b>
    </div>
  </div>
</template>

<script setup lang="ts">
export interface StatItem {
  label: string
  value: string | number
  unit?: string
  tone?: 'red' | 'orange' | 'purple' | 'green'
}

defineProps<{ items: StatItem[] }>()
</script>
