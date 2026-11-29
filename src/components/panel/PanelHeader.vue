<template>
  <header class="panel-header">
    <div class="panel-header__txt">
      <h2>{{ title }}<em v-if="sub">{{ sub }}</em></h2>
    </div>
    <div v-if="$slots.extra" class="panel-header__extra">
      <slot name="extra" />
    </div>
  </header>
</template>

<script setup lang="ts">
defineProps<{ title: string; sub?: string }>()
</script>
