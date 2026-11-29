<template>
  <section class="card panel-shell">
    <PanelHeader :title="title" :sub="sub">
      <template v-if="$slots['header-extra']" #extra>
        <slot name="header-extra" />
      </template>
    </PanelHeader>
    <div class="panel-body" :class="bodyClass">
      <slot />
    </div>
  </section>
</template>

<script setup lang="ts">
import PanelHeader from './PanelHeader.vue'

withDefaults(
  defineProps<{
    title: string
    sub?: string
    bodyClass?: string
  }>(),
  { sub: '', bodyClass: '' },
)
</script>
