<template>
  <div class="cp-proc">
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
 * 30%~50% 警示橙、70% 及以上达标绿、其余主题蓝。
 */
function rateClass(value: number) {
  if (value >= 30 && value < 50) return 'low'
  if (value >= 70) return 'high'
  return 'mid'
}
</script>

<style scoped>
.cp-proc {
  border: 1px solid #8DCEFF;
  border-radius: 4px;
  overflow: hidden;
}
/* 表头：浅蓝色带 + 加粗深字 + 底部分隔线；与数据行共用同一栅格，列严格对齐 */
.cp-th {
  padding: 15px 10px;
  font-weight: 700;
  font-size: 16px;
  color: #164387;
}

.cp-subjlist {
  display: flex;
  flex-direction: column;
  overflow-y: auto;
  background: linear-gradient(91.86deg, rgba(254, 254, 255, 0.88) -10.11%, rgba(220, 238, 255, 0.78) 107.13%);
  scrollbar-width: thin;
  scrollbar-color: #8FC7E855 transparent;
}
.cp-subjlist::-webkit-scrollbar {
  width: 4px;
}
.cp-subjlist::-webkit-scrollbar-thumb {
  background: #8FC7E855;
  border-radius: 2px;
}
/* 数据行与表头同内边距，避免列错位 */
.cp-subjlist .cp-tr {
  flex: 0 0 auto;
  padding: 10px;
  border-bottom: 1px solid #EAF6FF;
  color: #164387;
}
.cp-subjlist .cp-tr .no,
.cp-subjlist .cp-tr .nm {
  color: #164387;
  font-weight: 400;
  text-align: left;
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
/* 选中态沿用设计稿：不做额外底色或左侧色条，仅保留交互选中行为 */
</style>

<style>
/* 深色主题：沿用同一层级的表头与底板，不做斑马纹 / 选中底色 */
body.dark #chain-panel-left .cp-th {
  background: linear-gradient(90deg, #0D3A6B, #123F6E);
  border-bottom-color: #2F7FC2;
  color: #D8ECFF;
}
body.dark #chain-panel-left .cp-proc {
  border-color: #1B5A93;
}
body.dark #chain-panel-left .cp-subjlist {
  background: linear-gradient(91.86deg, #0B2E57dd, #082646cc);
}
body.dark #chain-panel-left .cp-tr,
body.dark #chain-panel-left .cp-tr .no,
body.dark #chain-panel-left .cp-tr .nm {
  color: #D8ECFF;
}
</style>
