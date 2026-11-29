<template>
  <Teleport to="#stage" defer>
    <div class="cp-proc-left-col">
      <PanelShell
        id="chain-panel-left"
        class="cp-proc-left"
        title="精深加工"
        sub="加 · 加工流通"
        body-class="cp-body cp-procbody"
      >
        <template v-if="data">
          <div class="cp-proc-scroll cp-proc-scroll-left">
            <KpiGrid :items="data.kpis" :icons="PROCESS_KPI_ICONS" />

            <section class="cp-proc-sec cp-proc-list">
              <SectionHead :title="`加工企业 · ${data.companies.length} 家`" :hint="`${townCount} 个乡镇`" />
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

  <PanelShell title="企业详情" sub="加 · 加工流通" body-class="cp-body cp-procbody">
    <template v-if="data && selected">
      <div class="cp-proc-detail">
        <SectionHead :title="selected.name" :hint="selected.short" />

        <!-- 顶部视频区（原静态照片位置）：有监控走视频墙，否则企业视频，照片作为封面兜底 -->
        <div class="cp-proc-media">
          <div v-if="monitorCameras.length" class="cp-proc-video cp-proc-video-wall">
            <EnterpriseVideoWall :cameras="monitorCameras" :show-bar="false" />
          </div>
          <video
            v-else
            :key="selected.id"
            ref="videoRef"
            class="cp-proc-video-el"
            :src="videoSrc || undefined"
            :poster="photo || undefined"
            controls
            autoplay
            :preload="videoSrc ? 'metadata' : 'none'"
            playsinline
          />
        </div>

        <div class="cp-proc-info">
          <div v-for="row in baseInfo" :key="row.label">
            <span>{{ row.label }}</span>
            <b :title="row.value">{{ row.value }}</b>
          </div>
        </div>

        <div class="cp-proc-block cp-proc-intro-block">
          <span class="cp-proc-label">企业介绍</span>
          <p class="cp-proc-intro">{{ selected.description }}</p>
        </div>

        <div class="cp-proc-block">
          <span class="cp-proc-label">产品介绍</span>
          <div class="cp-proc-products">
            <div v-for="item in companyProducts" :key="item.name" class="cp-proc-product">
              <img v-if="item.image" :src="item.image" :alt="item.name" />
              <b>{{ item.name }}</b>
            </div>
          </div>
        </div>
      </div>
    </template>
    <div v-else-if="error" class="cp-note">{{ error }}</div>
  </PanelShell>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import KpiGrid from '@/components/data-widgets/KpiGrid.vue'
import SectionHead from '@/components/data-widgets/SectionHead.vue'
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

const emit = defineEmits<{
  'company-select': [company: ProcessCompany, index: number]
}>()

const { data, error } = useProcessChain()
const { items: warningItems, error: warningError } = useAdminWarning()

const townCount = computed(() => (data.value ? new Set(data.value.companies.map(item => item.town)).size : 0))

/** 默认选中列表第一家，进入专题即展示详情 */
const activeIndex = ref(0)
const selected = computed<ProcessCompany | null>(() => data.value?.companies[activeIndex.value] ?? null)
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
.cp-proc-sec > :deep(.cp-h) {
  flex: none;
  margin: 0 0 8px;
}
.cp-proc-scroll-left > :deep(.cp-kpis) {
  flex: none;
}

/* 企业列表：占用剩余高度，行高随区块均分，容纳更多企业 */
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
  flex: 1 1 0;
  min-height: 27px;
}

/* 销售区域：按区块自身高度缩放，不随面板拉伸 */
.cp-proc-region {
  flex: none;
}
.cp-proc-region > :deep(.rpie) {
  flex: none;
  height: 256px;
}

/* 右侧企业详情 */
.cp-proc-detail {
  display: flex;
  flex: 1 1 0;
  flex-direction: column;
  gap: 8px;
  min-height: 0;
  margin-top: 10px;
  padding-right: 2px;
}
.cp-proc-detail > :deep(.cp-h) {
  flex: none;
  margin: 0;
}

/* 顶部视频区：按原型固定高度占据企业名下方的图片位置 */
.cp-proc-media {
  flex: none;
  height: 196px;
  overflow: hidden;
  border: 1px solid #8FC7E866;
  border-radius: 8px;
  background: #EAF6FF;
}
.cp-proc-media > .cp-proc-video {
  height: 100%;
  border: 0;
  border-radius: 0;
}
.cp-proc-media > .cp-proc-video-el {
  height: 100%;
}

/* 企业信息：按原型单列四行白底卡片，标签加粗、值普通 */
.cp-proc-info {
  display: flex;
  flex: none;
  flex-direction: column;
  gap: 3px;
  padding: 6px;
  border: 1px solid #8FC7E866;
  border-radius: 8px;
  background: linear-gradient(180deg, #eaf6ffcc, #ffffffcc);
}
.cp-proc-info > div {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
  padding: 3px 6px;
  font-size: 13.5px;
  line-height: 19px;
}
.cp-proc-info span {
  flex: none;
  min-width: 60px;
  font-weight: 700;
  color: #164387;
  white-space: nowrap;
}
.cp-proc-info b {
  overflow: hidden;
  font-size: 14px;
  font-weight: 400;
  color: #2a6fb5;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.cp-proc-block {
  display: flex;
  flex: none;
  flex-direction: column;
  gap: 5px;
  min-height: 0;
}
.cp-proc-label {
  flex: none;
  font-size: 15px;
  font-weight: 700;
  line-height: 20px;
  color: var(--brand);
}

.cp-proc-intro-block {
  flex: 0 0 auto;
}
.cp-proc-intro {
  flex: none;
  max-height: 128px;
  margin: 0;
  padding: 7px 9px;
  overflow-y: auto;
  background: #FFFFFFcc;
  border: 1px solid #8FC7E866;
  border-radius: 8px;
  color: var(--sub);
  font-size: 14.5px;
  line-height: 21px;
  overscroll-behavior: contain;
  scrollbar-width: thin;
  scrollbar-color: #8FC7E855 transparent;
}
.cp-proc-intro::-webkit-scrollbar {
  width: 4px;
}
.cp-proc-intro::-webkit-scrollbar-thumb {
  background: #8FC7E855;
  border-radius: 2px;
}

.cp-proc-products {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.cp-proc-product {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 3px 8px 3px 4px;
  background: #FFFFFFcc;
  border: 1px solid #8FC7E866;
  border-radius: 6px;
  font-size: 14px;
  line-height: 20px;
}
.cp-proc-product img {
  display: block;
  width: 26px;
  height: 26px;
  border-radius: 4px;
  object-fit: cover;
}
.cp-proc-product b {
  font-weight: 700;
  color: var(--brand);
}

/* 企业视频墙：顶部媒体区内的监控画面 */
.cp-proc-video {
  flex: none;
  overflow: hidden;
  background: #EAF6FF;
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
#chain-panel.cp-panel-host .panel-body.cp-body.cp-procbody,
.cp-proc-left-col .panel-body.cp-body.cp-procwarnbody {
  display: flex;
  flex-direction: column;
  overflow: hidden;
  padding: 10px 10px 8px;
}
/* 行政预警面板标题字号与其他面板一致 */
.cp-proc-left-col .panel-header h2 {
  font-size: 22px;
  line-height: 52px;
}
body.dark #chain-panel-left .cp-proc-scroll {
  scrollbar-color: #3E6F9F88 transparent;
}
body.dark #chain-panel-left .cp-proc-scroll::-webkit-scrollbar-thumb {
  background: #3E6F9F88;
}
body.dark #chain-panel .cp-proc-media {
  background: #0A2A52;
  border-color: #1B5A93;
}
body.dark #chain-panel .cp-proc-video,
body.dark #chain-panel .cp-proc-video-el {
  background: #04182C;
}
body.dark #chain-panel .cp-proc-info {
  background: linear-gradient(#0B2E57dd, #082646cc);
  border-color: #1B5A93;
}
body.dark #chain-panel .cp-proc-info span {
  color: #8FBEE4;
}
body.dark #chain-panel .cp-proc-info b {
  color: #D8ECFF;
}
body.dark #chain-panel .cp-proc-label {
  color: #8FBEE4;
}
body.dark #chain-panel .cp-proc-intro {
  background: #0A2A52aa;
  border-color: #1B5A93;
  color: #C9E3F8;
  scrollbar-color: #3E6F9F88 transparent;
}
body.dark #chain-panel .cp-proc-intro::-webkit-scrollbar-thumb {
  background: #3E6F9F88;
}
body.dark #chain-panel .cp-proc-product {
  background: linear-gradient(#0B2E57dd, #082646cc);
  border-color: #1B5A93;
}
body.dark #chain-panel .cp-proc-product b {
  color: #D8ECFF;
}
</style>
