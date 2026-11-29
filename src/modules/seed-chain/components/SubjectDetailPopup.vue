<template>
  <div class="subj-pop subj-pop-seed" :class="{ above: above }" :style="{ '--caret': caret }">
    <button class="x" type="button" title="关闭" @click="emit('close')">×</button>
    <h4>{{ subject.name }}</h4>
    <div class="town">{{ subject.town }} · 种苗繁育主体 ｜ 企业档案</div>
    <div v-if="photoSrc" class="photo">
      <img class="hatch-photo" :src="photoSrc" alt="繁育基地现场" />
    </div>
    <div class="kv">
      <div><span>企业法人</span><b class="txt">{{ subject.contact }}</b></div>
      <div><span>联系电话</span><b class="txt">{{ subject.phone || '—' }}</b></div>
      <div><span>存活率</span><b :class="rateClass">{{ rate.toFixed(1) }}%</b></div>
      <div><span>繁育尾数（万尾）</span><b>{{ subject.breedingQty.toLocaleString() }}</b></div>
      <div><span>存活量（万尾）</span><b>{{ subject.survivalQty.toLocaleString() }}</b></div>
    </div>
    <div class="bar"><i :style="{ width: barWidth, '--c': barColor }"></i></div>
    <template v-if="subject.desc">
      <div class="dhead">企业介绍</div>
      <p class="desc">{{ subject.desc }}</p>
    </template>
    <div v-if="subject.no" class="foot">备案号 {{ subject.no }}</div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { env } from '@/config/env';
import type { BreedingSubject } from '../types';

const props = defineProps<{
  subject: BreedingSubject;
  /** 弹窗翻到点位下方时置 true（下尖角变上尖角） */
  above?: boolean;
  /** 尖角横向位置（px），贴边避让时跟随点位 */
  caret?: string;
}>();

const emit = defineEmits<{ close: [] }>();

const rate = computed(() =>
  props.subject.breedingQty ? (props.subject.survivalQty / props.subject.breedingQty) * 100 : 0,
);
const rateClass = computed(() => (rate.value < 50 ? 'low' : rate.value < 65 ? 'mid' : ''));
const barColor = computed(() => (rate.value < 50 ? '#E29000' : rate.value < 65 ? '#0A6ED1' : '#00997F'));
const barWidth = computed(() => `${Math.min(100, rate.value).toFixed(1)}%`);
const photoSrc = computed(() => (props.subject.photo ? `${env.baseUrl}${props.subject.photo}` : ''));
</script>

<style scoped>
/* 种苗企业气泡：只放宽本弹窗，区块按内容自然排布，企业介绍独立滚动 */
.subj-pop-seed {
  display: flex;
  flex-direction: column;
  gap: 6px;
  width: 420px;
  padding: 10px 14px 9px;
}
.subj-pop-seed h4 {
  margin: 0 24px 0 0;
  font-size: 17.5px;
  line-height: 23px;
}
.subj-pop-seed .town {
  margin: 0;
  font-size: 15px;
  line-height: 18.5px;
}
.subj-pop-seed .photo {
  height: 64px;
  margin: 0;
}
.subj-pop-seed .kv {
  gap: 7px 8px;
}
/* 字体整体放大 2px，行高按比例同比放大 */
.subj-pop-seed .kv span {
  font-size: 14px;
  line-height: 16.5px;
}
.subj-pop-seed .kv b {
  font-size: 20px;
  line-height: 23.5px;
}
.subj-pop-seed .kv b.txt {
  font-size: 17px;
}
.subj-pop-seed .bar {
  margin: 0;
}
.subj-pop-seed .dhead {
  margin: 0;
  font-size: 14.5px;
  line-height: 18.5px;
}
.subj-pop-seed .desc {
  flex: none;
  height: var(--pop-desc-h, 150px);
  margin: 0;
  font-size: 14.5px;
  line-height: 19.5px;
  padding-right: 4px;
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-width: thin;
  scrollbar-color: #8FC7E855 transparent;
}
.subj-pop-seed .desc::-webkit-scrollbar {
  width: 4px;
}
.subj-pop-seed .desc::-webkit-scrollbar-thumb {
  background: #8FC7E855;
  border-radius: 2px;
}
.subj-pop-seed .foot {
  font-size: 14px;
  line-height: 16.5px;
}
.subj-pop-seed .x {
  font-size: 20px;
  line-height: 22px;
}
</style>
