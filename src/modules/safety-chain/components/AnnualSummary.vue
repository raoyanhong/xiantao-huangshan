<template>
  <div class="cp-annual">
    <div
      v-for="item in items"
      :key="item.label"
      class="cp-annual-item"
      :class="{ 'is-lead': item.icon === 'report' }"
    >
      <img :src="ANNUAL_ICONS[item.icon]" alt="" />
      <template v-if="item.icon === 'report'">
        <span class="cp-annual-label">{{ item.label }}</span>
        <b class="cp-annual-val">{{ item.value }}<small>{{ item.unit }}</small></b>
      </template>
      <div v-else class="cp-annual-meta">
        <span class="cp-annual-label">{{ item.label }}</span>
        <b class="cp-annual-val">{{ item.value }}<small>{{ item.unit }}</small></b>
      </div>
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
  grid-template-rows: 1fr 1fr;
  gap: 10px;
  flex: 1 1 0;
  min-height: 0;
}
.cp-annual-item {
  position: relative;
  display: flex;
  align-items: center;
  gap: 14px;
  min-width: 0;
  height: 100%;
  padding: 0 12px 0 18px;
  border: 1px solid rgba(255, 255, 255, 0.95);
  border-radius: 4px;
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.95) 0%, rgba(220, 238, 255, 0.85) 100%);
  box-shadow: 0 3px 8px rgba(22, 67, 135, 0.06);
  overflow: hidden;
}
.cp-annual-item::after {
  content: '';
  position: absolute;
  left: 8%;
  right: 8%;
  bottom: 0;
  height: 2px;
  background: linear-gradient(90deg, rgba(82, 186, 255, 0) 0%, rgba(82, 186, 255, 0.65) 28%, #c5fcff 50%, rgba(82, 186, 255, 0.65) 72%, rgba(82, 186, 255, 0) 100%);
  pointer-events: none;
}
.cp-annual-item.is-lead {
  grid-column: 1 / -1;
  gap: 18px;
  padding: 0 24px 0 22px;
}
.cp-annual-item img {
  width: 40px;
  height: 40px;
  flex: none;
}
.cp-annual-meta {
  display: flex;
  flex-direction: column;
  gap: 5px;
  min-width: 0;
}
.cp-annual-item.is-lead .cp-annual-label {
  flex: 1 1 auto;
  font-size: 18px;
}
.cp-annual-label {
  min-width: 0;
  font-size: 18px;
  font-weight: 700;
  line-height: 24px;
  color: #164387;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.cp-annual-val {
  flex: none;
  font-family: Bebas, "Microsoft YaHei", sans-serif;
  font-size: 27px;
  line-height: 28px;
  font-weight: 400;
  color: #2371f7;
  white-space: nowrap;
}
.cp-annual-val small {
  margin-left: 3px;
  font: 700 18px/24px "Microsoft YaHei", sans-serif;
  color: #164387;
}
body.dark .cp-annual-item {
  background: linear-gradient(180deg, #0e3562, #0a2a52);
  border-color: #1b5a93;
}
body.dark .cp-annual-label,
body.dark .cp-annual-val small {
  color: #d8ecff;
}
</style>
