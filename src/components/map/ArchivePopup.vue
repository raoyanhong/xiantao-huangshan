<template>
  <div
    class="subj-pop"
    :class="{ above, 'subj-pop-proc': popup.kind === 'proc' }"
    :style="{ '--caret': caret }"
  >
    <button class="x" type="button" title="关闭" @click="emit('close')">×</button>

    <template v-if="popup.kind === 'proc'">
      <h4>{{ popup.company.name }}</h4>
      <div class="town">{{ popup.company.town }} · 加工企业 ｜ 企业档案</div>
      <div v-if="procPhoto" class="photo">
        <img class="proc-photo" :src="procPhoto" :alt="popup.company.short" />
      </div>
      <div class="kv">
        <div><span>企业简称</span><b class="txt">{{ popup.company.short }}</b></div>
        <div><span>所属园区</span><b class="txt">{{ popup.company.area }}</b></div>
        <div style="grid-column: 1 / -1">
          <span>主营产品</span><b class="txt">{{ popup.company.products }}</b>
        </div>
      </div>
      <template v-if="popup.company.description">
        <div class="dhead">企业介绍</div>
        <p class="desc">{{ popup.company.description }}</p>
      </template>
      <div class="foot">
        联系人 {{ popup.company.contact.name }} · {{ popup.company.contact.phone }}
      </div>
    </template>

    <template v-else-if="popup.kind === 'pond'">
      <h4>塘口 {{ popup.pond.no }}</h4>
      <div class="town">{{ popup.pond.town }} · {{ pondSub }} ｜ 归属与基础信息</div>
      <div class="kv">
        <div><span>{{ popup.pond.ownerFarmer ? '所属养殖户' : '所属养殖范围' }}</span><b class="txt">{{ popup.pond.owner || '—' }}</b></div>
        <div><span>养殖面积（亩）</span><b>{{ popup.pond.area || '—' }}</b></div>
        <div><span>网箱（口）</span><b>{{ popup.pond.cage || '—' }}</b></div>
        <div><span>pH</span><b>{{ popup.pond.ph || '—' }}</b></div>
      </div>
      <div class="farm-contact"><span>村址</span><b>{{ popup.pond.addr }}</b></div>
      <div v-if="popup.pond.ownerFarmer" class="pond-owner">
        <button type="button" @click="emit('farmer-open', popup.pond.ownerFarmer)">
          查看所属养殖户档案
        </button>
      </div>
      <div v-if="popup.pond.status" class="foot">状态 {{ popup.pond.status }}</div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import type { ArchivePopupState } from './businessTypes';
import type { FarmerRecord } from '@/modules/farm-chain/types';
import { COMPANY_PHOTOS } from '@/modules/process-chain/company-photos';

const props = defineProps<{
  popup: ArchivePopupState;
  /** 弹窗翻到点位下方时置 true（下尖角变上尖角） */
  above?: boolean;
  /** 尖角横向位置（px），贴边避让时跟随点位 */
  caret?: string;
}>();

const emit = defineEmits<{
  close: [];
  'farmer-open': [farmer: FarmerRecord];
}>();

const pondSub = computed(() =>
  props.popup.kind === 'pond' && (props.popup.pond.source || '').startsWith('xthsyzt')
    ? '真实塘口'
    : '抽样塘口',
);

/** 加工企业照片：与右侧详情共用同一套已导出资源 */
const procPhoto = computed(() =>
  props.popup.kind === 'proc' ? COMPANY_PHOTOS[props.popup.company.id] ?? '' : '',
);
</script>

<style scoped>
/* ---------- 精深加工企业气泡：对齐种苗企业气泡口径，仅本变体生效 ---------- */
.subj-pop-proc {
  display: flex;
  flex-direction: column;
  gap: 6px;
  width: 420px;
  padding: 10px 14px 9px;
}
.subj-pop-proc h4 {
  margin: 0 24px 0 0;
  font-size: 17.5px;
  line-height: 23px;
}
.subj-pop-proc .town {
  margin: 0;
  font-size: 15px;
  line-height: 18.5px;
}
.subj-pop-proc .photo {
  height: 64px;
  margin: 0;
}
.subj-pop-proc .kv {
  gap: 7px 8px;
}
.subj-pop-proc .kv span {
  font-size: 14px;
  line-height: 16.5px;
}
.subj-pop-proc .kv b {
  font-size: 20px;
  line-height: 23.5px;
}
.subj-pop-proc .kv b.txt {
  font-size: 17px;
}
.subj-pop-proc .dhead {
  margin: 0;
  font-size: 14.5px;
  line-height: 18.5px;
}
.subj-pop-proc .desc {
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
.subj-pop-proc .desc::-webkit-scrollbar {
  width: 4px;
}
.subj-pop-proc .desc::-webkit-scrollbar-thumb {
  background: #8FC7E855;
  border-radius: 2px;
}
.subj-pop-proc .foot {
  font-size: 14px;
  line-height: 16.5px;
}
.subj-pop-proc .x {
  font-size: 20px;
  line-height: 22px;
}

.pond-owner { margin-top: 7px; text-align: right; }
.pond-owner button { border: 0; background: none; padding: 0; font-size: 12.5px; line-height: 16px;
  color: #0A6ED1; cursor: pointer; }
.pond-owner button:hover { color: var(--teal); }
:global(body.dark) .pond-owner button { color: #7FD0FF; }
</style>
