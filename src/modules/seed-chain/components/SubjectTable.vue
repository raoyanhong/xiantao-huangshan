<template>
  <div class="cp-th">
    <span>序号</span><span>企业名称</span><span>繁育量</span><span>存活量</span><span>存活率</span>
  </div>
  <div class="cp-subjlist">
    <div
      v-for="(subject, index) in subjects"
      :key="subject.id"
      class="cp-tr"
      :class="{ active: index === active }"
      :data-subj-locate="index"
      @click="emit('select', subject, index)"
    >
      <span class="no">{{ index + 1 }}</span>
      <span class="nm" :title="subject.name">{{ subject.name }}</span>
      <span class="q">{{ subject.breedingQty.toLocaleString() }}</span>
      <span class="s">{{ subject.survivalQty.toLocaleString() }}</span>
      <span class="r" :class="rateClass(rate(subject))">{{ rate(subject).toFixed(1) }}%</span>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { BreedingSubject } from '../types'

defineProps<{
  subjects: BreedingSubject[]
  /** 当前右侧详情对应的企业下标 */
  active?: number
}>()

const emit = defineEmits<{
  select: [subject: BreedingSubject, index: number]
}>()

function rate(subject: BreedingSubject) {
  return subject.breedingQty ? (subject.survivalQty / subject.breedingQty) * 100 : 0
}

/**
 * 存活率按设计稿三档着色：
 * 低于 50% 警示橙、50%~70% 主题蓝、70% 及以上达标绿。
 */
function rateClass(value: number) {
  if (value < 50) return 'low'
  if (value < 70) return 'mid'
  return 'high'
}
</script>

<style scoped>
/* 表头：浅色色带 + 加粗深字 + 底部分隔线；与数据行共用同一栅格与内边距，列严格对齐 */
.cp-th {
  padding: 6px;
  background: linear-gradient(90deg, #E1F1FF, #F5FBFF);
  border: 1px solid #8FC7E866;
  border-bottom: 1px solid #8FC7E8CC;
  border-radius: 6px 6px 0 0;
  font-weight: 700;
  color: #164387;
}
/* 数据行与表头同内边距，避免列错位 */
.cp-subjlist .cp-tr {
  padding: 0 6px;
}
/* 淡斑马纹辅助阅读；悬停与选中态优先 */
.cp-subjlist .cp-tr:nth-child(even):not(.active):not(:hover) {
  background: #F4FAFF;
}
/* 繁育量 / 存活量：主题蓝；存活率按档位橙 / 蓝 / 绿 */
.cp-tr .q,
.cp-tr .s,
.cp-tr .r.mid {
  color: #2371F7;
}
.cp-tr .r.low {
  color: #FF7B00;
}
.cp-tr .r.high {
  color: #11CA14;
}
/* 选中态：与右侧企业详情当前企业保持一致（沿用「精深加工」企业列表样式） */
.cp-tr.active {
  background: linear-gradient(90deg, #00A39922, #EAF6FF88);
  box-shadow: inset 3px 0 var(--teal);
}
.cp-tr.active .nm {
  font-weight: 700;
  color: #164387;
}
.cp-tr.active .no {
  color: var(--teal);
}
</style>

<style>
body.dark .cp-subjlist .cp-tr.active {
  background: #0D3A6B;
  box-shadow: inset 3px 0 var(--teal);
}
body.dark .cp-subjlist .cp-tr.active .nm {
  color: #EAF7FF;
}
/* 深色表头：冷光蓝色带，保持与浅色同一层级 */
body.dark .cp-seed-listsec .cp-th {
  background: linear-gradient(90deg, #0D3A6B, #123F6E);
  border-color: #1B5A93;
  border-bottom-color: #2F7FC2;
  color: #D8ECFF;
}
body.dark .cp-seed-listsec .cp-subjlist .cp-tr:nth-child(even):not(.active):not(:hover) {
  background: #0A2A52;
}
body.dark .cp-seed-listsec .cp-subjlist .cp-tr:hover {
  background: #0D3A6B;
}
</style>
