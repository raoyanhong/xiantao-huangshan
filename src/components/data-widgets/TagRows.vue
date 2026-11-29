<template>
  <div class="cp-topic-rows" :class="{ 'has-col': Boolean(labelWidth) }" :style="labelWidth ? { '--row-label-w': labelWidth } : undefined">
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

defineProps<{
  rows: TagRow[]
  /** 固定文案列宽：设置后数值列左对齐紧跟文案，标签自动靠右（对齐 Figma） */
  labelWidth?: string
}>()
</script>
