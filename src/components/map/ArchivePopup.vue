<template>
  <div
    class="subj-pop"
    :class="{
      above,
      'subj-pop-proc': popup.kind === 'proc',
      'subj-pop-pond': popup.kind === 'pond',
    }"
    :style="{ '--caret': caret }"
  >
    <button class="x" type="button" title="关闭" @click="emit('close')">
      <img v-if="popup.kind === 'pond'" :src="closeIcon" alt="" />
      <template v-else>×</template>
    </button>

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
      <div class="pond-head">
        <img class="pond-mark" :src="titleIcon" alt="" aria-hidden="true" />
        <h4>塘口 {{ popup.pond.no }}</h4>
      </div>

      <div class="pond-info">
        <div class="pond-row">
          <b class="pond-name">{{ popup.pond.owner || '—' }}</b>
          <button
            v-if="popup.pond.ownerFarmer"
            class="pond-owner-btn"
            type="button"
            @click="emit('farmer-open', popup.pond.ownerFarmer)"
          >
            查看所属养殖户档案
          </button>
        </div>
        <div class="pond-addr">
          <img :src="locationIcon" alt="" aria-hidden="true" />
          <span>{{ popup.pond.addr || '—' }}</span>
        </div>
      </div>

      <div class="pond-stats">
        <div class="pond-stat">
          <span>养殖面积</span>
          <b class="tone-blue">{{ pondValue(metrics.area) }}<i v-if="metrics.area">亩</i></b>
        </div>
        <div class="pond-stat">
          <span>塘口数量</span>
          <b class="tone-green">{{ pondValue(metrics.pondCount) }}<i v-if="metrics.pondCount">个</i></b>
        </div>
        <div class="pond-stat">
          <span>网箱数量</span>
          <b class="tone-orange">{{ pondValue(metrics.cageCount) }}<i v-if="metrics.cageCount">口</i></b>
        </div>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import type { ArchivePopupState } from './businessTypes';
import type { FarmerRecord } from '@/modules/farm-chain/types';
import { COMPANY_PHOTOS } from '@/modules/process-chain/company-photos';
import {
  HS_API_ENABLED,
  getMemberApply,
  getPondLocationsByMember,
} from '@/api/hs-api';
import titleIcon from '@/assets/image/farm/farmer-drawer-title.png';
import closeIcon from '@/assets/image/farm/icon-close.png';
import locationIcon from '@/assets/image/farm/location-pin.png';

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

/** 塘口指标：养殖面积 / 塘口数量 / 网箱数量，来源见下方 watch */
interface PondMetrics {
  area: number | null;
  pondCount: number | null;
  cageCount: number | null;
}
const metrics = ref<PondMetrics>({ area: null, pondCount: null, cageCount: null });
/** 快速切换塘口时只接受最后一次请求的结果 */
let metricsSeq = 0;

/**
 * 指标接口口径：
 * - 养殖面积、网箱数量：/member-applies/{id} 的 area / number
 * - 塘口数量：/pond-locations?memberId= 的 total（与 KPI「塘口总数」同表同口径）
 */
async function loadMetrics(memberId: number | undefined) {
  const seq = ++metricsSeq;
  metrics.value = { area: null, pondCount: null, cageCount: null };
  if (!HS_API_ENABLED || memberId === undefined) return;
  try {
    const [memberRes, pondsRes] = await Promise.allSettled([
      getMemberApply(memberId),
      getPondLocationsByMember(memberId),
    ]);
    if (seq !== metricsSeq) return;
    const member = memberRes.status === 'fulfilled' ? memberRes.value : null;
    const ponds = pondsRes.status === 'fulfilled' ? pondsRes.value : null;
    metrics.value = {
      area: member && Number.isFinite(Number(member.area)) ? Number(member.area) : null,
      pondCount: ponds ? ponds.total : null,
      cageCount: member && Number.isFinite(Number(member.number)) ? Number(member.number) : null,
    };
  } catch {
    // 接口失败保持占位符，不影响弹框与地图联动
  }
}

watch(
  () => (props.popup.kind === 'pond' ? props.popup.pond.ownerFarmer?.memberId : undefined),
  memberId => {
    void loadMetrics(memberId);
  },
  { immediate: true },
);

/** 塘口指标空值统一显示占位符 */
function pondValue(value: number | null | undefined) {
  return value === null || value === undefined || Number.isNaN(value) || value === 0 ? '—' : value;
}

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

/* ---------- 塘口气泡：按参考图一比一还原 ---------- */
.subj-pop-pond {
  display: flex;
  flex-direction: column;
  width: 300px;
  padding: 12px 13px 13px;
  border: 0;
  border-radius: 10px;
  background: linear-gradient(150deg, #fdfefff7, #dceefcf2);
  box-shadow: 0 12px 30px #0a4f8a33, 0 2px 6px #0a4f8a1f;
  font-family: 'Microsoft YaHei', 'PingFang SC', sans-serif;
  color: #164387;
}
/* 无边框外框：尖角改为旋转方块，与外框同底 */
.subj-pop-pond::after {
  bottom: -6px;
  width: 12px;
  height: 12px;
  margin-left: -6px;
  border: 0;
  border-radius: 1px;
  background: #eef7fef2;
  transform: rotate(45deg);
}
.subj-pop-pond.above::after {
  bottom: auto;
  top: -6px;
  border: 0;
}
.pond-head {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-right: 22px;
}
.pond-mark {
  flex: none;
  width: 26px;
  height: 26px;
  object-fit: contain;
}
.pond-head h4 {
  margin: 0;
  font-size: 16px;
  line-height: 22px;
  font-weight: 700;
  letter-spacing: 0.3px;
  color: #164387;
}
.subj-pop-pond .x {
  top: 12px;
  right: 10px;
  display: grid;
  place-items: center;
  width: 24px;
  height: 24px;
}
.subj-pop-pond .x img {
  display: block;
  width: 14px;
  height: 14px;
  object-fit: contain;
}

/* 基本信息白底块：姓名 + 查看档案按钮 + 地址 */
.pond-info {
  margin-top: 10px;
  padding: 10px 12px 12px;
  border-radius: 8px;
  background: linear-gradient(91.86deg, rgba(254, 254, 255, 0.9) -10.11%, rgba(220, 238, 255, 0.8) 107.13%);
  box-shadow: inset 0 0 0 1px #ffffff99;
}
.pond-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.pond-name {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 18px;
  line-height: 24px;
  font-weight: 700;
  color: #164387;
}
.pond-owner-btn {
  flex: none;
  width: 141px;
  height: 24px;
  padding: 0;
  border: 1px solid #2371f7;
  border-radius: 4px;
  background: transparent;
  font-family: inherit;
  font-size: 14px;
  line-height: 22px;
  white-space: nowrap;
  color: #2371f7;
  cursor: pointer;
}
.pond-owner-btn:hover {
  background: #2371f71a;
}
.pond-addr {
  display: flex;
  align-items: flex-start;
  gap: 4px;
  margin-top: 8px;
  font-size: 16px;
  line-height: 22px;
  color: #164387;
}
.pond-addr img {
  flex: none;
  width: 18px;
  height: 18px;
  margin-top: 2px;
  object-fit: contain;
}
.pond-addr span {
  min-width: 0;
  word-break: break-all;
}

/* 三项指标：复用详情抽屉的切图卡片口径 */
.pond-stats {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
  margin-top: 10px;
}
.pond-stat {
  display: flex;
  flex-direction: column;
  gap: 3px;
  padding: 8px 9px 9px;
  border-radius: 6px;
  background-image: url('@/assets/image/process/prod-tag-bg1.png');
  background-repeat: no-repeat;
  background-size: 100% 100%;
}
.pond-stat > span {
  font-size: 16px;
  line-height: 20px;
  font-weight: 700;
  color: #164387;
}
.pond-stat > b {
  display: flex;
  align-items: baseline;
  gap: 4px;
  font-family: Bebas, 'Microsoft YaHei', sans-serif;
  font-size: 22px;
  font-weight: 400;
  line-height: 24px;
  letter-spacing: 0.5px;
  color: #2371f7;
}
.pond-stat > b i {
  font-family: 'Microsoft YaHei', 'PingFang SC', sans-serif;
  font-style: normal;
  font-size: 16px;
  font-weight: 700;
  letter-spacing: 0;
  color: #164387;
}
.pond-stat > b.tone-blue {
  color: #2371f7;
}
.pond-stat > b.tone-green {
  color: #11ca14;
}
.pond-stat > b.tone-orange {
  color: #ff7b00;
}

/* 深色主题：只调外壳与文字，保持块面关系 */
:global(body.dark) .subj-pop-pond {
  border: 0;
  background: linear-gradient(150deg, #0b2e57fa, #061c3bfa);
  box-shadow: 0 12px 30px #00000059;
}
:global(body.dark) .subj-pop-pond::after {
  background: #0a2747;
}
:global(body.dark) .pond-head h4,
:global(body.dark) .pond-name,
:global(body.dark) .pond-addr {
  color: #eaf7ff;
}
:global(body.dark) .pond-info {
  background: linear-gradient(91.86deg, #0d3a6bcc, #0a2a52cc);
  box-shadow: inset 0 0 0 1px #1b5a93;
}
:global(body.dark) .pond-stat > span,
:global(body.dark) .pond-stat > b i {
  color: #8fbee4;
}
:global(body.dark) .pond-owner-btn {
  border-color: #7fd0ff;
  color: #7fd0ff;
}
</style>
