<template>
  <Teleport to="#stage" defer>
    <PanelShell
      id="chain-panel-left"
      class="cp-seed-left"
      title="种苗繁育"
      body-class="cp-seedbody cp-seedbody-left"
    >
      <template v-if="data">
        <div class="seed-kpis">
          <div v-for="(kpi, i) in data.kpis" :key="kpi.label" class="seed-kpi">
            <img class="seed-kpi-ico" :src="KPI_ICONS[i]" alt="" />
            <span class="seed-kpi-label">{{ kpi.label }}</span>
            <b class="seed-kpi-val">{{ kpi.value }}<small>{{ kpi.unit }}</small></b>
          </div>
        </div>
        <BlockTitle title="繁育主力方阵" />
        <SubjectTable :subjects="data.subjects" :active="activeIndex" @select="onSelect" />
      </template>
      <div v-else-if="error" class="cp-note">{{ error }}</div>
    </PanelShell>
  </Teleport>

  <PanelShell
    id="chain-panel-right"
    class="cp-seed-right"
    title="企业详情"
    body-class="cp-seedbody cp-seedbody-detail"
  >
    <template v-if="data && selected">
      <div class="seed-firm">
        <i class="seed-firm-bar" aria-hidden="true"></i>
        <b>{{ selected.name }}</b>
      </div>

      <div class="seed-media">
        <HlsVideoWall
          v-if="monitorCameras.length"
          :cameras="monitorCameras"
          :layouts="[1, 2]"
          :show-title="false"
          auto-layout
        />
        <video
          v-else
          ref="videoEl"
          :key="selected?.id"
          class="seed-video-el"
          :src="videoSrc || undefined"
          :poster="photoSrc"
          controls
          :preload="videoSrc ? 'metadata' : 'none'"
          playsinline
        />
      </div>

      <div class="seed-stats">
        <div>
          <span>繁育量(万尾)</span>
          <b class="n-blue">{{ fmt(selected.breedingQty) }}</b>
        </div>
        <div>
          <span>存活量(万尾)</span>
          <b class="n-green">{{ fmt(selected.survivalQty) }}</b>
        </div>
        <div>
          <span>库存量(万尾)</span>
          <b class="n-orange">{{ fmt(selected.stockQty) }}</b>
        </div>
      </div>

      <div class="seed-info-row">
        <div class="seed-info">
          <div><span>企业编号</span><b>{{ selected.id }}</b></div>
          <div><span>所属乡镇</span><b>{{ selected.town || '—' }}</b></div>
          <div><span>联系人</span><b>{{ selected.contact || '—' }}</b></div>
          <div><span>联系电话</span><b>{{ selected.phone || '—' }}</b></div>
        </div>
        <div class="seed-rate">
          <img :src="rateBadge" alt="" />
          <b class="n-red">{{ survivalRate.toFixed(1) }}%</b>
          <span>存活率</span>
        </div>
      </div>

      <BlockTitle title="企业介绍" />
      <p class="seed-intro">{{ selected.desc }}</p>
    </template>
    <div v-else-if="error" class="cp-note">{{ error }}</div>
  </PanelShell>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import PanelShell from '@/components/panel/PanelShell.vue'
import BlockTitle from '@/components/panel/BlockTitle.vue'
import HlsVideoWall from '@/components/video/HlsVideoWall.vue'
import { env } from '@/config/env'
import { findEnterpriseCameras } from '@/api/modules/enterprise-events'
import { useSeedChain } from './useSeedChain'
import SubjectTable from './components/SubjectTable.vue'
import type { BreedingSubject } from './types'
import type { HlsCamera } from '@/types/video'
import kpiTotal from '@/assets/image/seed/kpi-total.png'
import kpiSpec from '@/assets/image/seed/kpi-spec.png'
import kpiRate from '@/assets/image/seed/kpi-rate.png'
import kpiExpert from '@/assets/image/seed/kpi-expert.png'
import rateBadge from '@/assets/image/seed/rate-badge.png'

/** 总繁育量 / 规格苗 / 规格苗存活率 / 专家团队（与指标顺序一一对应） */
const KPI_ICONS = [kpiTotal, kpiSpec, kpiRate, kpiExpert]

const emit = defineEmits<{
  locate: [payload: { lon: number; lat: number; zoom: number; label: string }]
  /** 点击名录中的繁育主体 → 地图定位 + 高亮 + 企业档案 */
  'subject-select': [subject: BreedingSubject]
}>()

const { data, error } = useSeedChain()

/** 默认加载第一家，进入专题即展示右侧企业详情 */
const activeIndex = ref(0)
const selected = computed<BreedingSubject | null>(() => data.value?.subjects[activeIndex.value] ?? null)

/** 照片/视频来自 public/mock，按部署目录补前缀 */
const photoSrc = computed(() => (selected.value?.photo ? `${env.baseUrl}${selected.value.photo}` : ''))
const videoSrc = computed(() => (selected.value?.video ? `${env.baseUrl}${selected.value.video}` : ''))
/** 企业名称 → 摄像头编码 → 直播流；查不到点位时沿用原企业视频 */
const monitorCameras = ref<HlsCamera[]>([])
watch(selected, (subject, _prev, onCleanup) => {
  monitorCameras.value = []
  if (!subject) return
  let current = true
  onCleanup(() => { current = false })
  void findEnterpriseCameras(subject.name).then(list => {
    if (current) monitorCameras.value = list
  })
}, { immediate: true })

/** 存活率按当前主体实时计算，与表格口径一致 */
const survivalRate = computed(() => {
  const subject = selected.value
  return subject && subject.breedingQty ? (subject.survivalQty / subject.breedingQty) * 100 : 0
})

const fmt = (value: number) => value.toLocaleString()

/**
 * 自动播放：优先带声音起播；被浏览器策略拦截（NotAllowedError）时先静音起播，
 * 等用户第一次点击/按键/触摸时自动恢复声音，无需操作视频控件。
 */
const videoEl = ref<HTMLVideoElement | null>(null)
let unmuteArmed = false

function resumeWithSound() {
  disarmUnmute()
  const el = videoEl.value
  if (!el || !videoSrc.value) return
  el.muted = false
  void el.play().catch(() => {})
}

function disarmUnmute() {
  if (!unmuteArmed) return
  unmuteArmed = false
  document.removeEventListener('click', resumeWithSound, true)
  document.removeEventListener('keydown', resumeWithSound, true)
  document.removeEventListener('touchstart', resumeWithSound, true)
}

function armUnmuteOnce() {
  if (unmuteArmed) return
  unmuteArmed = true
  document.addEventListener('click', resumeWithSound, true)
  document.addEventListener('keydown', resumeWithSound, true)
  document.addEventListener('touchstart', resumeWithSound, true)
}

async function ensureVideoPlaying() {
  const el = videoEl.value
  if (!el || !videoSrc.value || !el.getClientRects().length) return
  el.muted = false
  try {
    await el.play()
  } catch (err) {
    if (err instanceof DOMException && err.name === 'NotAllowedError') {
      el.muted = true
      try {
        await el.play()
      } catch {
        /* 静音也被拒绝时保持控件可手动播放 */
      }
      armUnmuteOnce()
    }
  }
}

watch(videoSrc, async () => {
  await nextTick()
  void ensureVideoPlaying()
})
onMounted(() => void ensureVideoPlaying())
onBeforeUnmount(disarmUnmute)

function onSelect(subject: BreedingSubject, index: number) {
  activeIndex.value = index
  emit('locate', { lon: subject.lon, lat: subject.lat, zoom: 6000, label: subject.name })
  emit('subject-select', subject)
}

/** 地图点选繁育主体：按 id 对齐列表项，驱动右侧详情与左侧选中态（不触发地图飞行） */
function selectBySubject(subject: BreedingSubject) {
  const list = data.value?.subjects ?? []
  let index = list.findIndex(item => item.id === subject.id)
  if (index < 0) index = list.findIndex(item => item.name === subject.name || item.short === subject.short)
  if (index >= 0) activeIndex.value = index
}

defineExpose({ selectBySubject })
</script>

<style scoped lang="scss">
/* 设计稿令牌：文字统一 #164387，数字按语义取蓝 / 橙 / 绿 / 红 */
.seed-kpis,
.seed-firm,
.seed-stats,
.seed-rate,
.seed-info,
.seed-intro {
  --ink: #164387;
  --blue: #2371F7;
  --orange: #FF7B00;
  --green: #11CA14;
  --red: #FF4F52;
}

.seed-kpis {
  display: flex;
  flex: none;
  flex-direction: column;
  gap: 8px;
}
.seed-kpi {
  display: grid;
  grid-template-columns: 44px 1fr auto;
  align-items: center;
  gap: 10px;
  height: 92px;
  padding: 0 20px 0 15px;
  border-radius: 4px;
  background: linear-gradient(91.86deg, rgba(254, 254, 255, 0.88) -10.11%, rgba(220, 238, 255, 0.78) 107.13%);
  box-shadow: 0 2px 6px #0A4F8A14;
}
.seed-kpi-ico {
  width: 40px;
  height: 40px;
  object-fit: contain;
}
.seed-kpi-label {
  font-size: 18px;
  font-weight: 700;
  color: var(--ink);
  white-space: nowrap;
}
.seed-kpi-val {
  font-size: 22px;
  font-weight: 800;
  color: var(--blue);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
.seed-kpi-val small {
  margin-left: 3px;
  font-size: 18px;
  font-weight: 700;
  color: var(--ink);
}
.seed-firm {
  display: flex;
  flex: none;
  align-items: center;
  gap: 8px;
  min-height: 24px;
}
.seed-firm-bar {
  width: 4px;
  height: 18px;
  flex: none;
  border-radius: 2px;
  background: var(--blue);
}
.seed-firm b {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  font-size: 18px;
  font-weight: 800;
  color: var(--ink);
  text-overflow: ellipsis;
  white-space: nowrap;
}
.seed-media {
  flex: 0 0 260px;
  min-height: 0;
  overflow: hidden;
}
.seed-media :deep(.cp-ev) {
  height: 100%;
}
.seed-video-el {
  display: block;
  width: 100%;
  height: 100%;
  background: #061C3B;
  object-fit: cover;
}
.seed-stats {
  display: grid;
  flex: none;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
}
.seed-stats > div {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  justify-content: center;
  gap: 5px;
  padding: 10px 8px;
  border-radius: 4px;
  background: linear-gradient(90deg, #F1F7FD, #DDEFFD);
  box-shadow: 0 2px 6px rgba(10, 79, 138, 0.0784313725);
}
.seed-stats span {
  font-size: 16px;
  font-weight: 700;
  color: var(--ink);
  white-space: nowrap;
}
.seed-stats b {
  font-size: 22px;
  font-weight: 800;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
.seed-info-row {
  display: grid;
  flex: none;
  grid-template-columns: minmax(0, 1fr) 120px;
  gap: 8px;
}
.seed-info {
  display: flex;
  flex-direction: column;
  gap: 5px;
  padding: 8px;
  border-radius: 4px;
  background: linear-gradient(91.86deg, rgba(254, 254, 255, 0.88) -10.11%, rgba(220, 238, 255, 0.78) 107.13%);
}
.seed-info > div {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 3px 10px;
  border-radius: 4px;
  background: linear-gradient(91.38deg, rgba(168, 218, 255, 0.7) 0.31%, rgba(226, 242, 255, 0.5) 97.95%);
}
.seed-info span {
  flex: none;
  width: 64px;
  font-size: 16px;
  font-weight: 800;
  color: var(--ink);
  white-space: nowrap;
}
.seed-info b {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  font-size: 16px;
  font-weight: 400;
  color: var(--ink);
  text-overflow: ellipsis;
  white-space: nowrap;
}
.seed-rate {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 5px;
  padding: 8px 6px;
  border-radius: 4px;
  background: linear-gradient(91.86deg, rgba(254, 254, 255, 0.88) -10.11%, rgba(220, 238, 255, 0.78) 107.13%);
  box-shadow: 0 2px 6px rgba(10, 79, 138, 0.0784313725);
}
.seed-rate img {
  width: 90px;
  height: 90px;
  object-fit: contain;
}
.seed-rate b {
  font-size: 22px;
  font-weight: 800;
  font-variant-numeric: tabular-nums;
}
.seed-rate span {
  font-size: 16px;
  font-weight: 700;
  color: var(--ink);
}
.seed-intro {
  flex: none;
  max-height: 230px;
  margin: 0;
  padding: 10px;
  overflow-y: auto;
  border-radius: 4px;
  background: linear-gradient(91.86deg, rgba(254, 254, 255, 0.88) -10.11%, rgba(220, 238, 255, 0.78) 107.13%);
  color: var(--ink);
  font-size: 16px;
  line-height: 24px;
  text-align: justify;
  overscroll-behavior: contain;
  scrollbar-width: thin;
  scrollbar-color: #8FC7E855 transparent;
  text-indent: 2em;
}
.seed-intro::-webkit-scrollbar {
  width: 4px;
}
.seed-intro::-webkit-scrollbar-thumb {
  background: #8FC7E855;
  border-radius: 2px;
}
.n-blue { color: var(--blue); }
.n-green { color: var(--green); }
.n-orange { color: var(--orange); }
.n-red { color: var(--red); }
</style>

<!-- 暗色：限定在种苗繁育面板内，避免影响其他专题 -->
<style>
body.dark #chain-panel-left .seed-kpi-label,
body.dark #chain-panel .seed-firm b,
body.dark #chain-panel .seed-info span,
body.dark #chain-panel .seed-info b,
body.dark #chain-panel .seed-intro,
body.dark #chain-panel .seed-stats span,
body.dark #chain-panel .seed-rate span {
  color: #D8ECFF;
}
body.dark #chain-panel .seed-kpi,
body.dark #chain-panel .seed-stats > div,
body.dark #chain-panel .seed-info,
body.dark #chain-panel .seed-info > div,
body.dark #chain-panel .seed-rate,
body.dark #chain-panel .seed-intro {
  border-color: #1B5A93;
  background: linear-gradient(#0B2E57dd, #082646cc);
}
body.dark #chain-panel-left .seed-kpi {
  border-color: #1B5A93;
  background: linear-gradient(#0B2E57dd, #082646cc);
}
body.dark #chain-panel .seed-firm-bar {
  background: #4FC3F7;
}
body.dark #chain-panel .seed-intro {
  scrollbar-color: #3E6F9F88 transparent;
}
body.dark #chain-panel .seed-intro::-webkit-scrollbar-thumb {
  background: #3E6F9F88;
}
</style>

<!-- 定位与表格栅格按专题隔离（唯一类名）：PanelShell 的 .panel-body 属子组件，需用全局样式穿透 -->
<style>
#chain-panel-left.cp-seed-left {
  left: 24px;
  right: auto;
  top: 120px;
  bottom: 24px;
  height: auto;
  width: 400px;
}
/* .cp-seedbody-left 由 PanelShell 渲染，scoped 样式穿不透，统一在此声明 */
#chain-panel-left.cp-seed-left .panel-body.cp-seedbody-left {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 12px 14px;
  overflow: hidden;
}
/* 表格作为 flex 列容器：表头固定，数据区滚动 */
#chain-panel-left.cp-seed-left .panel-body.cp-seedbody-left .cp-proc {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  min-height: 0;
}
/* 表头与数据行共用栅格，字号严格按设计稿 16 / 18px */
#chain-panel-left.cp-seed-left .panel-body.cp-seedbody-left .cp-th,
#chain-panel-left.cp-seed-left .panel-body.cp-seedbody-left .cp-tr {
  grid-template-columns: 34px minmax(0, 1fr) 66px 58px 58px;
  gap: 4px;
}
#chain-panel-left.cp-seed-left .panel-body.cp-seedbody-left .cp-th {
  flex: none;
  padding: 10px;
  font-size: 16px;
  line-height: 22px;
}
#chain-panel-left.cp-seed-left .panel-body.cp-seedbody-left .cp-subjlist {
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
  scrollbar-width: thin;
  scrollbar-color: #8FC7E855 transparent;
}
#chain-panel-left.cp-seed-left .panel-body.cp-seedbody-left .cp-subjlist::-webkit-scrollbar {
  width: 4px;
}
#chain-panel-left.cp-seed-left .panel-body.cp-seedbody-left .cp-subjlist::-webkit-scrollbar-thumb {
  background: #8FC7E855;
  border-radius: 2px;
}
#chain-panel-left.cp-seed-left .panel-body.cp-seedbody-left .cp-tr {
  flex: 0 0 auto;
  min-height: 42px;
  font-size: 18px;
  line-height: 22px;
}
#chain-panel-left.cp-seed-left .panel-body.cp-seedbody-left .cp-tr  {
  .no,.nm {
    font-size: 16px;
  } 
}

#chain-panel-left.cp-seed-left .panel-body.cp-seedbody-left .cp-tr .q,
#chain-panel-left.cp-seed-left .panel-body.cp-seedbody-left .cp-tr .s,
#chain-panel-left.cp-seed-left .panel-body.cp-seedbody-left .cp-tr .r {
  font-size: 18px;
}
/* 右栏与左栏共用 PanelShell：隐藏专题容器玻璃框，由 PanelShell 提供同样的标题栏与底板 */
#chain-panel.cp-seed-host,
body.dark #chain-panel.cp-seed-host {
  background: transparent;
  border: 0;
  box-shadow: none;
  overflow: visible;
}
#chain-panel.cp-seed-host > .card.panel-shell.cp-seed-right {
  flex: 1;
  min-height: 0;
}
/* .cp-seedbody 由 PanelShell 渲染，scoped 样式穿不透 */
#chain-panel.cp-seed-host .panel-body.cp-seedbody {
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
#chain-panel.cp-seed-host .panel-body.cp-seedbody-detail {
  gap: 10px;
  padding: 10px 12px 14px;
  overflow-x: hidden;
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-width: thin;
  scrollbar-color: #8FC7E855 transparent;
}
#chain-panel.cp-seed-host .panel-body.cp-seedbody-detail::-webkit-scrollbar {
  width: 4px;
}
#chain-panel.cp-seed-host .panel-body.cp-seedbody-detail::-webkit-scrollbar-thumb {
  background: #8FC7E855;
  border-radius: 2px;
}
</style>
