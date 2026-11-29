<template>
  <div class="cp-h">
    <span>{{ title }}</span>
    <em v-if="hint">{{ hint }}</em>
    <slot name="action" />
  </div>
</template>

<script setup lang="ts">
defineProps<{
  title: string
  hint?: string
}>()
</script>
