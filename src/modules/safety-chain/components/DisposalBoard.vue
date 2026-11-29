<template>
  <div class="cp-disposal">
    <StatStrip :items="board.stats" />
    <div class="cp-topic-subhead">
      <span>待处理</span>
      <button class="cp-topic-more" type="button" @click="emit('more')">更多&gt;</button>
    </div>
    <div class="cp-disposal-rows">
      <div
        v-for="(text, index) in board.rows"
        :key="index"
        class="cp-disposal-row"
        role="button"
        tabindex="0"
        @click="emit('select', text)"
      >
        <span class="nm" :title="text">{{ text }}</span>
        <button type="button" title="地图定位入口（演示环境待接入）" @click.stop="emit('locate', text)">地图定位</button>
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
  select: [text: string]
}>()
</script>

<style scoped>
.cp-disposal {
  display: flex;
  flex-direction: column;
  gap: 10px;
  height: 100%;
  min-height: 0;
}
.cp-disposal-rows {
  display: flex;
  flex-direction: column;
  gap: 1px;
  flex: 1 1 0;
  min-height: 0;
  border-radius: 4px;
  overflow: hidden;
  border: 1px solid rgba(255, 255, 255, 0.88);
}
.cp-disposal-row {
  display: flex;
  align-items: center;
  flex: 1 1 0;
  gap: 10px;
  min-width: 0;
  padding: 0 12px;
  border: 0;
  border-bottom: 1px solid rgba(161, 208, 244, 0.35);
  border-radius: 0;
  background: linear-gradient(180deg, rgba(254, 254, 255, 0.92) 0%, rgba(226, 242, 255, 0.74) 100%);
  cursor: pointer;
  transition: background 0.15s ease;
}
.cp-disposal-row:hover {
  background: linear-gradient(180deg, #ffffff 0%, #d8eeff 100%);
}
.cp-disposal-row:last-child {
  border-bottom: 0;
}
.cp-disposal-row::before {
  content: '';
  width: 6px;
  height: 6px;
  flex: none;
  border-radius: 1px;
  background: #ffae00;
  transform: rotate(45deg);
}
.cp-disposal-row .nm {
  flex: 1 1 auto;
  min-width: 0;
  font-family: "Microsoft YaHei", "PingFang SC", sans-serif;
  font-size: 16px;
  line-height: 22px;
  font-weight: 400;
  color: #164387;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.cp-disposal-row button {
  flex: none;
  height: 26px;
  padding: 0 10px;
  border: 1px solid #6ba8f2;
  border-radius: 3px;
  background: rgba(234, 246, 255, 0.75);
  color: #2371f7;
  font-size: 14px;
  line-height: 24px;
  cursor: pointer;
  white-space: nowrap;
}
.cp-disposal-row button:hover {
  background: #e6f2ff;
  border-color: #2371f7;
}
body.dark .cp-disposal-row {
  background: linear-gradient(180deg, #0e3562, #0a2a52);
  border-color: #1b5a93;
}
body.dark .cp-disposal-row .nm {
  color: #d8ecff;
}
body.dark .cp-disposal-row button {
  background: rgba(14, 53, 98, 0.85);
  border-color: #2b73b5;
  color: #8fd0ff;
}
</style>
