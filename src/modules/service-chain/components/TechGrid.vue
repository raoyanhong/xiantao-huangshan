<template>
  <div class="cp-tech">
    <div v-for="item in items" :key="item.name" class="cp-tech-item">
      <span class="cp-tech-name">{{ item.name }}</span>
      <div class="cp-tech-vals">
        <b>{{ item.sessions }}</b>
        <em>{{ item.participants }}</em>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { TechTraining } from '../types'

defineProps<{ items: TechTraining[] }>()
</script>

<style scoped>
.cp-tech {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}
.cp-tech-item {
  min-width: 0;
  padding: 7px 9px;
  border: 1px solid #cfe6f7;
  border-radius: 6px;
  background: linear-gradient(180deg, #fff, #eaf6ff);
}
.cp-tech-name {
  display: block;
  font-size: 16px;
  line-height: 22px;
  color: var(--ink);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.cp-tech-vals {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 4px;
  min-width: 0;
}
.cp-tech-vals b,
.cp-tech-vals em {
  font-family: Bebas, "Microsoft YaHei", sans-serif;
  font-size: 22px;
  line-height: 28px;
  font-weight: 400;
  white-space: nowrap;
}
.cp-tech-vals b {
  color: var(--brand);
}
.cp-tech-vals em {
  font-style: normal;
  color: var(--red);
}
body.dark .cp-tech-item {
  background: linear-gradient(180deg, #0e3562, #0a2a52);
  border-color: #1b5a93;
}
body.dark .cp-tech-name {
  color: #d8ecff;
}
</style>
