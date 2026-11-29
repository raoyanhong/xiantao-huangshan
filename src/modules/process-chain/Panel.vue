<template>
  <Teleport to="#stage" defer>
    <div class="cp-proc-left-col">
      <PanelShell
        id="chain-panel-left"
        class="cp-proc-left"
        title="精深加工"
        body-class="cp-body cp-procbody"
      >
        <template v-if="data">
          <div class="cp-proc-scroll cp-proc-scroll-left">
            <KpiGrid :items="data.kpis" :icons="PROCESS_KPI_ICONS" />

            <section class="cp-proc-sec cp-proc-list">
              <BlockTitle>加工企业 · <em class="seed-sec-num">{{ data.companies.length }}</em> 家</BlockTitle>
              <CompanyTable :companies="data.companies" :active="activeIndex" @select="onSelect" />
            </section>

            <!-- 屏蔽：加工产品轮播（代码保留，恢复时去掉 v-if="false" 即可） -->
            <section v-if="false" class="cp-proc-sec">
              <SectionHead title="加工产品" hint="10 类" />
              <ProductCarousel :products="data?.products ?? []" />
            </section>

            <!-- 屏蔽：加工产品销售区域（代码保留，恢复时去掉 v-if="false" 即可） -->
            <section v-if="false" class="cp-proc-sec cp-proc-region">
              <SectionHead title="加工产品销售区域" hint="占比 %" />
              <RegionPie :regions="data?.regions ?? []" />
            </section>
          </div>
        </template>
        <div v-else-if="error" class="cp-note">{{ error }}</div>
      </PanelShell>

      <PanelShell
        class="cp-proc-warning"
        title="行政预警"
        body-class="cp-body cp-procbody cp-procwarnbody"
      >
        <AdminWarningList v-if="warningItems.length" :items="warningItems" />
        <div v-else-if="warningError" class="cp-note">{{ warningError }}</div>
      </PanelShell>
    </div>
  </Teleport>

  <PanelShell
    id="chain-panel-right"
    class="cp-proc-right"
    title="企业详情"
    body-class="cp-body cp-procbody cp-procbody-detail"
  >
    <template v-if="hasWorkshopWarning" #header-extra>
      <button class="proc-warning-button" type="button" aria-haspopup="dialog" @click="warningOpen = true">
        预警
      </button>
    </template>
    <template v-if="data && selected">
      <div class="seed-firm">
        <i class="seed-firm-bar" aria-hidden="true"></i>
        <b>{{ selected.name }}</b>
      </div>

      <!-- 顶部视频区：有监控走视频墙，否则企业视频，照片作为封面兜底 -->
      <div class="seed-media">
        <div v-if="monitorCameras.length" class="cp-proc-video cp-proc-video-wall">
          <EnterpriseVideoWall :cameras="monitorCameras" :show-title="false" />
        </div>
        <video
          v-else
          :key="selected.id"
          ref="videoRef"
          class="seed-video-el"
          :src="videoSrc || undefined"
          :poster="photo || undefined"
          controls
          autoplay
          :preload="videoSrc ? 'metadata' : 'none'"
          playsinline
        />
      </div>

      <div class="seed-info">
        <div v-for="row in baseInfo" :key="row.label">
          <span>{{ row.label }}</span>
          <b :title="row.value">{{ row.value }}</b>
        </div>
      </div>

      <BlockTitle title="企业介绍" />
      <p class="seed-intro">{{ selected.description }}</p>

      <BlockTitle title="产品介绍" />
      <div class="proc-prod-tags">
        <span v-for="item in companyProducts" :key="item.name" class="proc-prod-tag">{{ item.name }}</span>
      </div>
    </template>
    <div v-else-if="error" class="cp-note">{{ error }}</div>
  </PanelShell>

  <WorkshopWarningDialog v-if="hasWorkshopWarning" v-model="warningOpen" />
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import KpiGrid from '@/components/data-widgets/KpiGrid.vue'
import SectionHead from '@/components/data-widgets/SectionHead.vue'
import BlockTitle from '@/components/panel/BlockTitle.vue'
import PanelShell from '@/components/panel/PanelShell.vue'
import { env } from '@/config/env'
import type { ProcessCompany } from './types'
import { useProcessChain } from './useProcessChain'
import { resolveProductImage, PROCESS_KPI_ICONS } from './assets'
import { useAdminWarning } from './useAdminWarning'
import { COMPANY_PHOTOS } from './company-photos'
import { COMPANY_VIDEOS } from './company-videos'
import { companyCameras } from './company-cameras'
import CompanyTable from './components/CompanyTable.vue'
import EnterpriseVideoWall from './components/EnterpriseVideoWall.vue'
import ProductCarousel from './components/ProductCarousel.vue'
import RegionPie from './components/RegionPie.vue'
import AdminWarningList from './components/AdminWarningList.vue'
import WorkshopWarningDialog from './components/WorkshopWarningDialog.vue'

const emit = defineEmits<{
  'company-select': [company: ProcessCompany, index: number]
}>()

const { data, error } = useProcessChain()
const { items: warningItems, error: warningError } = useAdminWarning()

/** 默认选中列表第一家，进入专题即展示详情 */
const activeIndex = ref(0)
const selected = computed<ProcessCompany | null>(() => data.value?.companies[activeIndex.value] ?? null)
// 图三的监控事件对应允泰坊，按企业编号限定按钮与事件的归属。
const hasWorkshopWarning = computed(() => selected.value?.id === 'XT-JG-2026-001')
const warningOpen = ref(false)
watch(hasWorkshopWarning, available => {
  if (!available) warningOpen.value = false
})
const photo = computed(() => (selected.value ? COMPANY_PHOTOS[selected.value.id] ?? '' : ''))
/** 企业视频：仅登记过的企业挂源，其余保持空播放器 */
const videoSrc = computed(() => {
  const id = selected.value?.id
  const src = id ? COMPANY_VIDEOS[id] : ''
  return src ? `${env.baseUrl}${src}` : ''
})
/** 登记过监控点的企业（允泰坊/同星/迎客源）走 HLS 视频墙，其余保留原企业视频 */
const monitorCameras = computed(() => companyCameras(selected.value?.id))

const videoRef = ref<HTMLVideoElement | null>(null)
let unlockBound = false

/** 浏览器策略拒绝有声播放后：首次交互时恢复声音并继续播放 */
function bindSoundUnlock() {
  if (unlockBound) return
  unlockBound = true
  const unlock = () => {
    document.removeEventListener('click', unlock, true)
    document.removeEventListener('keydown', unlock, true)
    document.removeEventListener('touchstart', unlock, true)
    unlockBound = false
    const video = videoRef.value
    if (!video) return
    video.muted = false
    if (video.paused) video.play().catch(() => {})
  }
  document.addEventListener('click', unlock, true)
  document.addEventListener('keydown', unlock, true)
  document.addEventListener('touchstart', unlock, true)
}

/** 先尝试有声自动播放；被拒时降级为静音起播，等首次交互恢复声音 */
async function resumePlay() {
  const video = videoRef.value
  if (!video || !videoSrc.value || !video.paused) return
  try {
    await video.play()
  } catch (error) {
    if (!(error instanceof DOMException) || error.name !== 'NotAllowedError') return
    video.muted = true
    bindSoundUnlock()
    try {
      await video.play()
    } catch {
      /* 静音起播也被拒时保持暂停，等用户操作 */
    }
  }
}

watch(videoSrc, async src => {
  if (!src) return
  await nextTick()
  resumePlay()
}, { immediate: true })

function onVisibilityChange() {
  if (document.visibilityState === 'visible') resumePlay()
}
onMounted(() => document.addEventListener('visibilitychange', onVisibilityChange))
onBeforeUnmount(() => document.removeEventListener('visibilitychange', onVisibilityChange))

const baseInfo = computed(() => {
  const company = selected.value
  if (!company) return []
  // 按设计原型：单列四行，顺序为 企业编号 / 所属乡镇 / 联系人 / 联系电话
  return [
    { label: '企业编号', value: company.id },
    { label: '所属乡镇', value: company.town },
    { label: '联系人', value: company.contact.name },
    { label: '联系电话', value: company.contact.phone },
  ]
})

/** 企业主营产品：按分隔符拆自 products，可对上产品区数据时带出产品图 */
const companyProducts = computed(() => {
  const company = selected.value
  if (!company) return []
  return company.products
    .split(/[·/、,，]/)
    .map(name => name.trim())
    .filter(Boolean)
    .map(name => {
      const hit = data.value?.products.find(item => item.name === name)
      return { name, image: hit ? resolveProductImage(hit.imageKey) : '' }
    })
})

function onSelect(company: ProcessCompany, index: number) {
  activeIndex.value = index
  emit('company-select', company, index)
}

/** 地图点选企业：按 id 对齐列表项，驱动右侧详情与左侧选中态（不触发地图飞行） */
function selectByCompany(company: ProcessCompany) {
  const list = data.value?.companies ?? []
  let index = list.findIndex(item => item.id === company.id)
  if (index < 0) index = list.findIndex(item => item.short === company.short || item.name === company.name)
  if (index >= 0) activeIndex.value = index
}

defineExpose({ selectByCompany })
</script>

<style scoped>
.proc-warning-button {
  width: 80px;
  height: 32px;
  padding: 0;
  border: 0;
  background: url('@/assets/image/topic/process/warning/panel-button.svg') center no-repeat;
  color: #eaf6ff;
  font: inherit;
  font-size: 16px;
  cursor: pointer;
}

.proc-warning-button:hover {
  filter: brightness(1.1);
}
</style>

<style scoped>
/* 左侧双面板容器：上「精深加工」下「行政预警」，整体定位沿用公共左栏规则 */
.cp-proc-left-col {
  position: absolute;
  left: 24px;
  right: auto;
  top: 120px;
  bottom: 24px;
  width: 400px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  z-index: 21;
}
/* 左栏按 7:4 分配：精深加工 7 份、行政预警 4 份（gap 由容器单独扣除） */
.cp-proc-left-col > .card.panel-shell:first-child {
  flex: 7 1 0;
  min-height: 0;
}
.cp-proc-left-col > .card.panel-shell:last-child {
  flex: 4 1 0;
  min-height: 0;
}

/* 左侧指标区：加工企业表格吃掉 KPI 之外的全部剩余高度（加工产品/销售区域已屏蔽） */
.cp-proc-scroll {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  gap: 9px;
  min-height: 0;
  margin-top: 10px;
  padding-right: 2px;
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-width: thin;
  scrollbar-color: #8FC7E855 transparent;
}
.cp-proc-scroll::-webkit-scrollbar {
  width: 4px;
}
.cp-proc-scroll::-webkit-scrollbar-track {
  background: transparent;
}
.cp-proc-scroll::-webkit-scrollbar-thumb {
  background: #8FC7E855;
  border-radius: 2px;
}
.cp-proc-scroll::-webkit-scrollbar-thumb:hover {
  background: #8FC7E877;
}

.cp-proc-sec {
  display: flex;
  flex: none;
  flex-direction: column;
  min-height: 0;
}
.cp-proc-sec > .panel-block-title {
  flex: none;
  margin: 0 0 8px;
}
/* 企业列表标题保留表格间距 */
.cp-proc-list > .panel-block-title {
  flex: none;
}
/* 数量单独保留亮蓝（与「繁育主力方阵」数值同色） */
.seed-sec-num {
  font-style: normal;
  color: #2371f7;
}
.cp-proc-scroll-left > :deep(.cp-kpis) {
  flex: none;
}

/* 企业列表：与种苗繁育「繁育主力方阵」同款 — 表头固定、数据区滚动、42px 行高 */
.cp-proc-list {
  flex: 1 1 auto;
  min-height: 200px;
}
.cp-proc-list > :deep(.cp-proc) {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  min-height: 0;
}
.cp-proc-list :deep(.cp-proclist) {
  flex: 1 1 auto;
  min-height: 0;
}
.cp-proc-list :deep(.cp-proclist .cp-tr) {
  flex: 0 0 auto;
  min-height: 42px;
}

/* 销售区域：按区块自身高度缩放，不随面板拉伸 */
.cp-proc-region {
  flex: none;
}
.cp-proc-region > :deep(.rpie) {
  flex: none;
  height: 256px;
}

/* 右侧企业详情：与种苗繁育「企业详情」同一套视觉语言 */
.seed-firm,
.seed-info,
.seed-intro {
  --ink: #164387;
  --blue: #2371F7;
  --orange: #FF7B00;
  --green: #11CA14;
  --red: #FF4F52;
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

/* 顶部视频区：与种苗繁育同款 260px 固定高度 */
.seed-media {
  flex: 0 0 260px;
  min-height: 0;
  overflow: hidden;
}
.seed-media > .cp-proc-video {
  height: 100%;
}
.seed-video-el {
  display: block;
  width: 100%;
  height: 100%;
  background: #061C3B;
  object-fit: cover;
}

/* 企业信息：外层渐变卡 + 内嵌蓝色圆角行，标签固定 64px 宽 */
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

/* 产品介绍：设计稿同款三标签，背景用用户提供的浅蓝渐变 + 底部亮光 PNG */
.proc-prod-tags {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
}
.proc-prod-tag {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 44px;
  padding: 0 6px;
  border-radius: 6px;
  background-image: url('@/assets/image/process/prod-tag-bg.png');
  background-size: 100% 100%;
  background-repeat: no-repeat;
  font-size: 16px;
  font-weight: 700;
  line-height: 20px;
  color: var(--ink);
  text-align: center;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* 企业视频墙：顶部媒体区内的监控画面 */
.cp-proc-video {
  flex: none;
  overflow: hidden;
}
.cp-proc-video-wall {
  display: flex;
  height: 100%;
  padding: 5px 6px;
}
.cp-proc-video-el {
  display: block;
  width: 100%;
  height: 100%;
  background: #EAF6FF;
  object-fit: contain;
}
</style>

<!-- 暗色：右侧企业详情与左侧滚动区（全局选择器，限定在两个面板容器内） -->
<style>
/* 左栏容器已负责定位；原 #chain-panel-left 全局绝对定位需在此复位，保证两卡片顺序堆叠 */
#chain-panel-left.cp-proc-left {
  position: relative;
  left: auto;
  right: auto;
  top: auto;
  bottom: auto;
  width: 100%;
  height: auto;
}
/* body 由 PanelShell 渲染，scoped 穿不透；左右统一内边距与底部留白 */
#chain-panel-left .panel-body.cp-body.cp-procbody,
.cp-proc-left-col .panel-body.cp-body.cp-procwarnbody {
  display: flex;
  flex-direction: column;
  overflow: hidden;
  padding: 10px 10px 8px;
}
/* 行政预警：设计稿卡片左右留白 20px（524px 宽），按 400px 面板等比换算为 15px */
.cp-proc-left-col .panel-body.cp-body.cp-procwarnbody {
  padding: 12px 15px 8px;
}
/* 右侧详情：与种苗繁育企业详情同款纵向排布 + 细滚动条 */
#chain-panel .panel-body.cp-body.cp-procbody.cp-procbody-detail {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 10px 12px 14px;
  overflow-x: hidden;
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-width: thin;
  scrollbar-color: #8FC7E855 transparent;
}
#chain-panel .panel-body.cp-body.cp-procbody.cp-procbody-detail::-webkit-scrollbar {
  width: 4px;
}
#chain-panel .panel-body.cp-body.cp-procbody.cp-procbody-detail::-webkit-scrollbar-thumb {
  background: #8FC7E855;
  border-radius: 2px;
}
body.dark #chain-panel .panel-body.cp-body.cp-procbody.cp-procbody-detail {
  scrollbar-color: #3E6F9F88 transparent;
}
body.dark #chain-panel .panel-body.cp-body.cp-procbody.cp-procbody-detail::-webkit-scrollbar-thumb {
  background: #3E6F9F88;
}

/* 加工企业表格：高优先级覆盖 prototype.css 栅格，与种苗繁育表格同款 4 列 */
#chain-panel-left.cp-proc-left .panel-body.cp-body.cp-procbody .cp-th,
#chain-panel-left.cp-proc-left .panel-body.cp-body.cp-procbody .cp-tr {
  grid-template-columns: 34px minmax(0, 1fr) 78px 88px;
  gap: 4px;
}
/* 行政预警面板标题字号与其他面板一致 */
.cp-proc-left-col .panel-header h2 {
  font-size: 22px;
  line-height: 52px;
}
/* 行政预警标题按设计稿放大（524px 稿 30px 字 → 400px 面板 24px） */
.cp-proc-left-col .cp-proc-warning .panel-header h2 {
  font-size: 24px;
}
body.dark #chain-panel-left .cp-proc-scroll {
  scrollbar-color: #3E6F9F88 transparent;
}
body.dark #chain-panel-left .cp-proc-scroll::-webkit-scrollbar-thumb {
  background: #3E6F9F88;
}
/* 右侧企业详情暗色：与种苗繁育同一层级 */
body.dark #chain-panel .seed-firm b,
body.dark #chain-panel .seed-info span,
body.dark #chain-panel .seed-info b,
body.dark #chain-panel .seed-intro {
  color: #D8ECFF;
}
body.dark #chain-panel .seed-firm-bar {
  background: #4FC3F7;
}
body.dark #chain-panel-left .seed-sec-num {
  color: #4FC3F7;
}
body.dark #chain-panel .seed-info,
body.dark #chain-panel .seed-info > div,
body.dark #chain-panel .seed-intro {
  border-color: #1B5A93;
  background: linear-gradient(#0B2E57dd, #082646cc);
}
body.dark #chain-panel .seed-video-el,
body.dark #chain-panel .cp-proc-video {
  background: #04182C;
}
body.dark #chain-panel .seed-intro {
  scrollbar-color: #3E6F9F88 transparent;
}
body.dark #chain-panel .seed-intro::-webkit-scrollbar-thumb {
  background: #3E6F9F88;
}
body.dark #chain-panel .proc-prod-tag {
  background-image: linear-gradient(#0B2E57dd, #082646cc);
  color: #D8ECFF;
}

/* 精深加工 KPI：与健康养殖同款卡片与字色 */
.cp-proc-left-col .cp-kpis.cp-kpis-icon { gap: 10px; }
.cp-proc-left-col .cp-kpi {
  height: 88px;
  padding: 0 12px;
  gap: 7px;
  border: none;
  border-radius: 4px;
  background: linear-gradient(91.86deg, rgba(254, 254, 255, 0.88) -10.11%, rgba(220, 238, 255, 0.78) 107.13%);
  box-shadow: 0 2px 6px #2b7cc414, inset 0 -2px 0 #bfe6ffcc;
}
.cp-proc-left-col .cp-kpi-ico {
  width: 50px;
  height: 50px;
  padding: 0;
  border: 0;
  background: transparent;
}
/* KpiGrid DOM 数值在前，反转主轴使标签在上、数值在下（对齐 FarmKpiGrid） */
.cp-proc-left-col .cp-kpis.cp-kpis-icon .cp-kpi-main { flex-direction: column-reverse; gap: 3px; }
/* 字号：标签/单位 18px 深蓝加粗，数值 22px 亮蓝 */
.cp-proc-left-col .cp-kpis.cp-kpis-icon .cp-kpi-main span {
  font: 700 18px/24px "Microsoft YaHei", "PingFang SC", sans-serif !important;
  color: #164387;
}
.cp-proc-left-col .cp-kpis.cp-kpis-icon .cp-kpi b {
  font-size: 22px !important;
  line-height: 26px;
  color: #2371f7;
}
.cp-proc-left-col .cp-kpis.cp-kpis-icon .cp-kpi b small {
  font: 700 18px/24px "Microsoft YaHei", "PingFang SC", sans-serif !important;
  margin-left: 4px;
  color: #164387;
}
body.dark .cp-proc-left-col .cp-kpis.cp-kpis-icon .cp-kpi-main span,
body.dark .cp-proc-left-col .cp-kpis.cp-kpis-icon .cp-kpi b small {
  color: #8fbee4;
}
body.dark .cp-proc-left-col .cp-kpis.cp-kpis-icon .cp-kpi b {
  color: #d8ecff;
}
</style>
