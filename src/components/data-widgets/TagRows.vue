<template>
  <div class="cp-topic-rows">
    <div v-for="row in rows" :key="row.label" class="cp-topic-row">
      <span class="nm" :title="row.label">{{ row.label }}</span>
      <span v-if="row.value" class="vl">{{ row.value }}</span>
      <span v-if="row.tag" class="tg" :class="row.tone ? `tone-${row.tone}` : ''">{{ row.tag }}</span>
      <slot v-if="$slots.action" name="action" :row="row" />
    </div>
  </div>
</template>

<script setup lang="ts">
export interface TagRow {
  label: string
  value?: string
  tag?: string
  tone?: 'blue' | 'green' | 'purple' | 'red'
}

defineProps<{ rows: TagRow[] }>()
</script>
