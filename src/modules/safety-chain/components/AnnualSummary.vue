<template>
  <div class="cp-annual">
    <div
      v-for="item in items"
      :key="item.label"
      class="cp-annual-item"
      :class="{ 'is-lead': item.icon === 'report' }"
    >
      <img :src="ANNUAL_ICONS[item.icon]" alt="" />
      <span>{{ item.label }}</span>
      <b>{{ item.value }}<small>{{ item.unit }}</small></b>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ANNUAL_ICONS } from '../assets'
import type { AnnualSummaryItem } from '../types'

defineProps<{ items: AnnualSummaryItem[] }>()
</script>

<style scoped>
.cp-annual {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}
.cp-annual-item {
  display: flex;
  align-items: center;
  gap: 4px;
  min-width: 0;
  padding: 6px;
  border: 1px solid #cfe6f7;
  border-radius: 6px;
  background: linear-gradient(180deg, #fff, #eaf6ff);
}
.cp-annual-item.is-lead {
  grid-column: 1 / -1;
}
.cp-annual-item img {
  width: 30px;
  height: 30px;
  flex: none;
}
.cp-annual-item span {
  flex: 1 1 auto;
  min-width: 0;
  font-size: 16px;
  line-height: 22px;
  color: var(--ink);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.cp-annual-item b {
  flex: none;
  font-family: Bebas, "Microsoft YaHei", sans-serif;
  font-size: 22px;
  line-height: 28px;
  color: var(--brand);
  white-space: nowrap;
}
.cp-annual-item b small {
  margin-left: 2px;
  font: 400 16px/20px "Microsoft YaHei", sans-serif;
  color: var(--sub);
}
body.dark .cp-annual-item {
  background: linear-gradient(180deg, #0e3562, #0a2a52);
  border-color: #1b5a93;
}
body.dark .cp-annual-item span {
  color: #d8ecff;
}
</style>
