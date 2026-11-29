<template>
  <svg viewBox="0 0 40 40" :width="size" :height="size" :aria-label="label">
    <template v-if="kind === 'sun'">
      <circle cx="20" cy="20" r="8" fill="#F5B23C" />
      <g stroke="#F5B23C" stroke-width="2" stroke-linecap="round">
        <path d="M20 4v3" /><path d="M20 33v3" /><path d="M4 20h3" /><path d="M33 20h3" />
        <path d="M8.7 8.7l2.1 2.1" /><path d="M29.2 29.2l2.1 2.1" />
        <path d="M31.3 8.7l-2.1 2.1" /><path d="M10.8 29.2l-2.1 2.1" />
      </g>
    </template>
    <template v-else-if="kind === 'suncloud'">
      <circle cx="13" cy="12" r="5.2" fill="#F5B23C" />
      <g stroke="#F5B23C" stroke-width="1.6" stroke-linecap="round">
        <path d="M13 3v2" /><path d="M4 12h2" /><path d="M6.6 5.6l1.5 1.5" /><path d="M19.4 5.6l-1.5 1.5" />
      </g>
      <path d="M11 28.5a6.5 6.5 0 0 1 .3-13A9 9 0 0 1 28.7 15.6a6.4 6.4 0 0 1 .8 12.9H11z" fill="#B9CFE0" stroke="#8FB6D0" stroke-width="1" />
    </template>
    <template v-else-if="kind === 'cloud' || kind === 'fog'">
      <path d="M11 28.5a6.5 6.5 0 0 1 .3-13A9 9 0 0 1 28.7 15.6a6.4 6.4 0 0 1 .8 12.9H11z" fill="#B9CFE0" stroke="#8FB6D0" stroke-width="1" />
      <g v-if="kind === 'fog'" stroke="#9CB6C8" stroke-width="1.8" stroke-linecap="round">
        <path d="M9 32h22" /><path d="M12 36h18" />
      </g>
    </template>
    <template v-else-if="kind === 'rain'">
      <path d="M11 28.5a6.5 6.5 0 0 1 .3-13A9 9 0 0 1 28.7 15.6a6.4 6.4 0 0 1 .8 12.9H11z" fill="#B9CFE0" stroke="#8FB6D0" stroke-width="1" />
      <g stroke="#2E86D8" stroke-width="2" stroke-linecap="round">
        <path d="M14 30l-2 5" /><path d="M20 30l-2 5" /><path d="M26 30l-2 5" />
      </g>
    </template>
    <template v-else>
      <path d="M11 28.5a6.5 6.5 0 0 1 .3-13A9 9 0 0 1 28.7 15.6a6.4 6.4 0 0 1 .8 12.9H11z" fill="#B9CFE0" stroke="#8FB6D0" stroke-width="1" />
      <path d="M21 29l-5 7h4l-2 4 7-8h-4l2-3z" fill="#F5B23C" />
    </template>
  </svg>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { weatherInfo } from '../weather'

const props = withDefaults(defineProps<{
  code: number
  size?: number
}>(), {
  size: 34,
})

const label = computed(() => weatherInfo(props.code)[0])
const kind = computed(() => weatherInfo(props.code)[1])
</script>
