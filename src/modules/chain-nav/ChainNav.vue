<template>
  <div id="chain-rail">
    <button
      v-for="segment in segments"
      :key="segment.k"
      class="cr"
      :class="{ active: active === segment.k }"
      :title="segment.n"
      type="button"
      @click="emit('select', segment.k)"
    >
      <i>{{ segment.c }}</i><span>{{ segment.n }}</span>
    </button>
  </div>
</template>

<script setup lang="ts">
import type { ChainKey } from '@/stores/chain'
import { SEGMENTS } from './config'

defineProps<{
  active: ChainKey
}>()

const emit = defineEmits<{
  select: [key: ChainKey]
}>()

const segments = SEGMENTS
</script>
