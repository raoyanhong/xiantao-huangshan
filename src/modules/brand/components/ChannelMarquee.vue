<template>
  <div class="bch-tickwrap">
    <div class="bch-tick">
      <div v-for="(item, index) in doubled" :key="index" class="bch-tk">
        <ChannelLogo :channel="item.key" />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { ChannelBrand } from '../types'
import ChannelLogo from './ChannelLogo.vue'

const props = defineProps<{
  channels: ChannelBrand[]
}>()

/** 双份副本：CSS translateX(-50%) 无缝滚动 */
const doubled = computed(() => [...props.channels, ...props.channels])
</script>
