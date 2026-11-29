<template>
  <div class="cp-det" :class="{ 'is-fill': fill }">
    <div v-for="item in items" :key="item.label">
      <span>{{ item.label }}</span>
      <b>{{ item.value }}</b>
      <i v-if="item.note" :title="item.note">{{ item.note }}</i>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { DetailItem } from '@/api/types'

withDefaults(defineProps<{
  items: DetailItem[]
  /** 撑满容器高度，行高按剩余空间均分 */
  fill?: boolean
}>(), {
  fill: false,
})
</script>

<style scoped>
.cp-det.is-fill {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  height: 100%;
}
.cp-det.is-fill > div {
  flex: 1 1 0;
  min-height: 27px;
}
</style>
