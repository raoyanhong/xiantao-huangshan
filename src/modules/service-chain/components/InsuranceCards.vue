<template>
  <div class="cp-insurance">
    <div v-for="item in items" :key="item.label" class="cp-insurance-item">
      <span>{{ item.label }}</span>
      <b>{{ item.value }}</b>
      <em>{{ item.note }}</em>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { ServiceDetail } from '../types'

defineProps<{ items: ServiceDetail[] }>()
</script>

<style scoped>
.cp-insurance {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}
.cp-insurance-item {
  min-width: 0;
  padding: 7px 9px;
  border: 1px solid #cfe6f7;
  border-radius: 6px;
  background: linear-gradient(180deg, #fff, #eaf6ff);
}
.cp-insurance-item span {
  display: block;
  font-size: 16px;
  line-height: 22px;
  color: var(--ink);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.cp-insurance-item b {
  display: block;
  font-family: Bebas, "Microsoft YaHei", sans-serif;
  font-size: 22px;
  line-height: 28px;
  color: var(--brand);
  white-space: nowrap;
}
.cp-insurance-item em {
  display: block;
  font-style: normal;
  font-size: 16px;
  line-height: 20px;
  color: var(--sub);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
body.dark .cp-insurance-item {
  background: linear-gradient(180deg, #0e3562, #0a2a52);
  border-color: #1b5a93;
}
body.dark .cp-insurance-item span {
  color: #d8ecff;
}
</style>
