<template>
  <div class="cp-disposal">
    <StatStrip :items="board.stats" />
    <div class="cp-topic-subhead">
      <span>待处理</span>
      <button class="cp-topic-more" type="button" @click="emit('more')">更多&gt;</button>
    </div>
    <div class="cp-disposal-rows">
      <div v-for="(text, index) in board.rows" :key="index" class="cp-disposal-row">
        <span class="nm" :title="text">{{ text }}</span>
        <button type="button" title="地图定位入口（演示环境待接入）" @click="emit('locate', text)">地图定位</button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import StatStrip from '@/components/data-widgets/StatStrip.vue'
import type { DisposalBoard } from '../types'

defineProps<{ board: DisposalBoard }>()
const emit = defineEmits<{
  more: []
  locate: [text: string]
}>()
</script>

<style scoped>
.cp-disposal {
  display: flex;
  flex-direction: column;
  gap: 8px;
  height: 100%;
  min-height: 0;
}
.cp-disposal-rows {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-height: 0;
  overflow: auto;
}
.cp-disposal-row {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  padding: 4px 7px;
  border: 1px solid #d8eaf8;
  border-radius: 6px;
  background: linear-gradient(180deg, #fff, #eff8ff);
}
.cp-disposal-row::before {
  content: '';
  width: 6px;
  height: 6px;
  flex: none;
  border-radius: 50%;
  background: #f5a623;
}
.cp-disposal-row .nm {
  flex: 1 1 auto;
  min-width: 0;
  font-size: 16px;
  line-height: 22px;
  color: var(--ink);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.cp-disposal-row button {
  flex: none;
  padding: 0 6px;
  border: 1px solid #8fbee4;
  border-radius: 4px;
  background: #eaf6ff;
  color: #1a6fb5;
  font-size: 16px;
  line-height: 20px;
  cursor: pointer;
  white-space: nowrap;
}
.cp-disposal-row button:hover {
  background: #d8eeff;
}
body.dark .cp-disposal-row {
  background: linear-gradient(180deg, #0e3562, #0a2a52);
  border-color: #1b5a93;
}
body.dark .cp-disposal-row .nm {
  color: #d8ecff;
}
</style>
