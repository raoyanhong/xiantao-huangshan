<template>
  <svg v-if="name === 'farmers'" class="sg-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round">
    <circle cx="12" cy="7" r="3.4" /><path d="M4.5 20c0-3.8 3.4-6 7.5-6s7.5 2.2 7.5 6" />
  </svg>
  <svg v-else-if="name === 'area'" class="sg-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round">
    <path d="M3 6h18v12H3zM3 11h18M9 6v12" />
  </svg>
  <svg v-else-if="name === 'ponds'" class="sg-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7">
    <path d="M4 5h16v14H4zM4 10h16M4 15h16M10 5v14" />
  </svg>
  <svg v-else-if="name === 'monitor'" class="sg-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
    <path d="M12 20.5a4.2 4.2 0 0 0 4.2-4.2c0-3.1-4.2-9.3-4.2-9.3S7.8 13.2 7.8 16.3A4.2 4.2 0 0 0 12 20.5Z" />
    <path d="M12 3v2M4.8 5.8l1.4 1.4M19.2 5.8l-1.4 1.4" />
  </svg>
  <svg v-else class="sg-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round">
    <path d="M12 3l8 4v10l-8 4-8-4V7l8-4ZM4 7l8 4 8-4M12 11v10" />
  </svg>
</template>

<script setup lang="ts">
import type { ScaleKey } from '../types'

defineProps<{
  name: ScaleKey
}>()
</script>
