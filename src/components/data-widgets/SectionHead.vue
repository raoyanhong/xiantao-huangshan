<template>
  <BlockTitle :title="title">
    <template #action>
      <em v-if="hint" class="cp-section-hint">{{ hint }}</em>
      <slot name="action" />
    </template>
  </BlockTitle>
</template>

<script setup lang="ts">
import BlockTitle from '@/components/panel/BlockTitle.vue'

defineProps<{
  title: string
  hint?: string
}>()
</script>

<style scoped>
.cp-section-hint {
  min-width: 0;
  overflow: hidden;
  font-size: 11.5px;
  font-style: normal;
  font-weight: 400;
  color: #7b93ad;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>

<style>
body.dark .cp-section-hint {
  color: #8fbee4;
}
</style>
