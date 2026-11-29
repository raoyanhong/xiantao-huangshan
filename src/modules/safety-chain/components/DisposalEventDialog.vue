<template>
  <el-dialog
    v-model="visible"
    class="xt-dialog ded-dialog"
    width="908px"
    append-to="#stage"
    align-center
    :lock-scroll="false"
    :z-index="95"
    :show-close="false"
    modal-class="ded-mask"
    :aria-label="heading"
  >
    <div class="ded-shell">
      <div class="ded-header">
        <span class="ded-diamond"><i /></span>
        <h2>{{ heading }}</h2>
        <button class="ded-close" type="button" aria-label="关闭" @click="visible = false">✕</button>
      </div>

      <p v-if="loading || error || !detail" class="ded-state" role="status">
        {{ loading ? '正在加载处置事件…' : error || '暂无处置事件明细' }}
        <button v-if="error && retryable" class="cp-topic-more" type="button" @click="retry++">重试</button>
      </p>
      <div v-else class="ded-body">
        <!-- 左侧：处置事件信息 + 视频及图片 (572px) -->
        <div class="ded-left">
          <div class="ded-subhead">
            <span>处置事件信息</span>
          </div>
          <div class="ded-info-card">
            <div class="ded-event-title">{{ detail.title }}</div>
            <div class="ded-event-time">{{ detail.time }}<template v-if="remoteDetail?.sourceTypeName"> · {{ remoteDetail.sourceTypeName }}</template></div>
            <div class="ded-kv-box">
              <div class="ded-kv-row">
                <span class="k">当事人</span>
                <span class="v">{{ detail.party }}</span>
              </div>
              <div class="ded-kv-row">
                <span class="k">抽查地点</span>
                <span class="v">{{ detail.location }}</span>
              </div>
              <div class="ded-kv-row">
                <span class="k">抽查单位</span>
                <span class="v">{{ detail.unit }}</span>
              </div>
              <div class="ded-kv-row">
                <span class="k">不合格项</span>
                <span class="v">{{ detail.item }}</span>
              </div>
            </div>
          </div>

          <div class="ded-subhead ded-media-head">
            <span>视频及图片</span>
            <a v-if="reportUrl" class="ded-report-link" :href="reportUrl" target="_blank" rel="noopener noreferrer">查看检测报告</a>
          </div>
          <div class="ded-media-card">
            <VideoWall v-if="open && showLiveMedia" embedded />
            <div v-else-if="open && eventStatus === '已办结'" class="ded-completed-media">
              <div class="cp-media-tabs" role="tablist" aria-label="归档媒体类型">
                <button type="button" class="cp-video-tab" role="tab" :aria-selected="completedTab === 'photo'" @click="completedTab = 'photo'">图片</button>
                <button type="button" class="cp-video-tab" role="tab" :aria-selected="completedTab === 'video'" @click="completedTab = 'video'">视频</button>
              </div>
              <div v-if="completedTab === 'photo'" class="ded-media-photos" role="tabpanel" aria-label="图片">
                <img v-for="(photo, index) in completedPhotos" :key="photo" :src="photo" :alt="`已办结照片 ${index + 1}`" />
              </div>
              <DisposalVideoCarousel v-else :videos="completedVideos" />
            </div>
            <p v-else class="ded-state ded-media-placeholder">暂无影像资料</p>
          </div>
        </div>

        <!-- 右侧：处置流程 (286px) -->
        <div class="ded-right">
          <div class="ded-subhead">
            <span>处置流程</span>
          </div>
          <div class="ded-flow-card">
            <ol class="ded-timeline">
              <li v-for="step in flow" :key="step.tag" :class="`is-${step.phase}`" :aria-current="step.phase === 'current' ? 'step' : undefined">
                <strong>{{ step.tag }}</strong>
                <time v-if="step.time">{{ step.time }}</time>
                <p>{{ step.content }}</p>
                <p v-if="step.contact" class="ded-flow-contact" title="包保人示例姓名">包保人：{{ step.contact }}</p>
              </li>
            </ol>
          </div>
        </div>
      </div>
    </div>
  </el-dialog>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { HsApiError } from '@/api/hs-api'
import { getDisposal, type DisposalDetail, type DisposalRow } from '@/api/modules/detection-disposals'
import VideoWall from '@/modules/farm-chain/components/VideoWall.vue'
import DisposalVideoCarousel from './DisposalVideoCarousel.vue'
import { SAFETY_FIGMA_DATA, type DisposalEventDetail } from '../figmaData'
import { disposalTime } from '../disposal'
import { buildDisposalFlow } from '../disposal-flow'
import { pickCompletedPhotos } from '../disposal-photos'
import { buildCompletedVideos } from '../disposal-videos'
import '@/styles/embedded-media-tabs.css'

const props = defineProps<{
  open: boolean
  event?: DisposalRow
  showFeaturedPhoto?: boolean
}>()

const emit = defineEmits<{
  close: []
}>()

const visible = computed({
  get: () => props.open,
  set: value => {
    if (!value) emit('close')
  },
})

const remoteDetail = ref<DisposalDetail>()
const loading = ref(false)
const error = ref('')
const retry = ref(0)
const retryable = ref(true)
const demoDetail = SAFETY_FIGMA_DATA.disposalEvent
const isDemo = computed(() => Boolean(props.event && props.event.id < 0 && props.event.eventTitle === demoDetail.title))
const eventStatus = computed(() => remoteDetail.value?.disposalStatus ?? props.event?.disposalStatus)
const heading = computed(() => `${eventStatus.value ?? '处置'}事件`)
const showLiveMedia = computed(() => eventStatus.value === '待处理' || eventStatus.value === '处理中')
const completedPhotos = ref<string[]>([])
const completedTab = ref<'photo' | 'video'>('photo')
const detail = computed<DisposalEventDetail | undefined>(() => {
  if (isDemo.value) return demoDetail
  const row = remoteDetail.value
  if (!row) return
  return {
    title: row.eventTitle,
    time: disposalTime(row.eventTime),
    party: [row.partyName, row.partyRole].filter(Boolean).join(' · ') || '—',
    location: row.checkLocation || row.district || '—',
    unit: [row.checkUnit, row.inspector].filter(Boolean).join(' · ') || '—',
    item: row.unqualifiedItem || '—',
  }
})
const flow = computed(() => {
  if (remoteDetail.value) return buildDisposalFlow(remoteDetail.value)
  if (!props.event || !isDemo.value) return []
  return buildDisposalFlow({
    ...props.event,
    eventTime: demoDetail.time,
    checkLocation: demoDetail.location,
    unqualifiedItem: demoDetail.item,
  })
})
const completedVideos = computed(() => buildCompletedVideos(flow.value[0]?.time))
const reportUrl = computed(() => {
  const raw = remoteDetail.value?.reportAttUrl?.trim()
  if (!raw) return
  try {
    const url = new URL(raw, window.location.href)
    if (url.protocol === 'https:' || url.protocol === 'http:') return url.href
  } catch {
    // 无效附件地址不展示入口。
  }
})
// 弹窗关闭或切换记录后，迟到的详情响应不能覆盖当前事件。
watch([() => props.open, () => props.event, retry], async ([open, event], _, onCleanup) => {
  remoteDetail.value = undefined
  loading.value = false
  error.value = ''
  retryable.value = true
  if (!open || !event) return
  if (event.id < 0) return
  let current = true
  onCleanup(() => { current = false })
  loading.value = true
  try {
    const response = await getDisposal(event.id)
    if (current) remoteDetail.value = response
  } catch (failure) {
    if (current) {
      retryable.value = !(failure instanceof HsApiError && failure.status === 404)
      error.value = retryable.value ? '处置事件详情加载失败' : '该处置事件已不存在'
    }
  } finally {
    if (current) loading.value = false
  }
})

watch([() => props.open, () => props.event?.id, eventStatus, () => props.showFeaturedPhoto], ([open, id, status, showFeaturedPhoto]) => {
  completedTab.value = 'photo'
  completedPhotos.value = open && id !== undefined && status === '已办结' ? pickCompletedPhotos(showFeaturedPhoto) : []
})
</script>

<style>
.ded-state {
  margin: 18px;
  text-align: center;
}
.ded-mask {
  background: rgba(12, 38, 72, 0.22) !important;
  backdrop-filter: blur(2px);
}
.el-dialog.xt-dialog.ded-dialog {
  width: 908px;
  padding: 0;
  border-radius: 4px;
  overflow: hidden;
  border: 1px solid rgba(255, 255, 255, 0.92);
  background: linear-gradient(180deg, rgba(236, 247, 255, 0.92) 0%, rgba(218, 238, 255, 0.88) 100%);
  backdrop-filter: blur(20px);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.95),
    inset 0 0 24px rgba(135, 198, 250, 0.35),
    0 16px 40px rgba(14, 58, 114, 0.26);
}
.el-dialog.xt-dialog.ded-dialog .el-dialog__header {
  display: none;
}
.el-dialog.xt-dialog.ded-dialog .el-dialog__body {
  padding: 0;
}
body.dark .el-dialog.xt-dialog.ded-dialog {
  border-color: #2468a6;
  background: linear-gradient(180deg, rgba(13, 47, 89, 0.94) 0%, rgba(7, 29, 58, 0.96) 100%);
}
</style>

<style scoped>
.ded-shell {
  width: 908px;
  height: 598px;
  display: flex;
  flex-direction: column;
  font-family: "Microsoft YaHei", "PingFang SC", sans-serif;
}
.ded-header {
  height: 41px;
  flex: none;
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 0 14px 0 18px;
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.55) 0%, rgba(226, 242, 255, 0.12) 100%);
}
.ded-diamond {
  width: 22px;
  height: 22px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 3px;
  background: rgba(255, 255, 255, 0.82);
  box-shadow: 0 0 6px rgba(255, 255, 255, 0.8);
  transform: rotate(45deg);
}
.ded-diamond i {
  width: 8px;
  height: 8px;
  border-radius: 1px;
  background: #ffae00;
}
.ded-header h2 {
  margin: 0;
  font-size: 16px;
  font-weight: 700;
  line-height: 32px;
  color: #164387;
}
.ded-close {
  margin-left: auto;
  width: 28px;
  height: 28px;
  border: 0;
  background: transparent;
  color: #6b8cb5;
  font-size: 18px;
  line-height: 28px;
  cursor: pointer;
}
.ded-close:hover {
  color: #2371f7;
}
.ded-body {
  flex: 1 1 0;
  min-height: 0;
  display: grid;
  grid-template-columns: 572px 286px;
  gap: 16px;
  padding: 0 17px 17px;
}
.ded-left,
.ded-right {
  display: flex;
  flex-direction: column;
  min-height: 0;
}
.ded-subhead {
  height: 32px;
  flex: none;
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 8px;
  font-size: 16px;
  font-weight: 700;
  color: #164387;
}
.ded-subhead > span {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}
.ded-subhead > span::before {
  content: '';
  width: 3px;
  height: 16px;
  border-radius: 2px;
  background: #2371f7;
}
.ded-info-card {
  height: 240px;
  flex: none;
  padding: 14px 8px 8px;
  border: 1px solid rgba(205, 232, 252, 0.85);
  border-radius: 4px;
  background: rgba(226, 242, 255, 0.52);
  box-shadow: inset 0 0 18px rgba(145, 206, 252, 0.42);
}
.ded-event-title {
  padding-left: 16px;
  font-size: 16px;
  font-weight: 700;
  line-height: 21px;
  color: #164387;
}
.ded-event-time {
  margin-top: 5px;
  padding-left: 16px;
  font-size: 16px;
  line-height: 21px;
  color: #164387;
}
.ded-kv-box {
  margin-top: 9px;
  height: 160px;
  padding: 8px 10px;
  border-radius: 4px;
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.42) 0%, rgba(226, 242, 255, 0.22) 100%);
  display: flex;
  flex-direction: column;
  gap: 5px;
}
.ded-kv-row {
  height: 32px;
  display: flex;
  align-items: center;
  padding: 0 8px;
  border-radius: 4px;
  background: linear-gradient(90deg, rgba(164, 214, 255, 0.52) 0%, rgba(214, 236, 255, 0.26) 48%, rgba(226, 242, 255, 0) 100%);
  font-size: 16px;
  color: #164387;
}
.ded-kv-row .k {
  flex: 0 0 76px;
  width: 76px;
  font-weight: 700;
  color: #164387;
}
.ded-kv-row .v {
  flex: 1 1 auto;
  min-width: 0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.ded-media-head {
  margin-top: 8px;
}
.ded-report-link {
  color: inherit;
  font-size: 13px;
  text-decoration: underline;
}
.ded-media-card {
  flex: 1;
  min-height: 0;
  display: flex;
  padding: 8px;
  border: 1px solid rgba(205, 232, 252, 0.85);
  border-radius: 4px;
  background: rgba(226, 242, 255, 0.52);
  box-shadow: inset 0 0 18px rgba(145, 206, 252, 0.42);
}
.ded-media-placeholder {
  margin: auto;
}
.ded-completed-media {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 7px;
  min-height: 0;
}
.ded-media-photos {
  flex: 1;
  min-height: 0;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  grid-template-rows: minmax(0, 1fr);
  gap: 8px;
  width: 100%;
}
.ded-media-photos img {
  display: block;
  width: 100%;
  height: 100%;
  min-height: 0;
  object-fit: contain;
  border: 1px solid rgba(169, 210, 241, 0.75);
  border-radius: 4px;
}

/* 右侧处置流程 (286x500) */
.ded-flow-card {
  height: 500px;
  flex: none;
  display: flex;
  flex-direction: column;
  padding: 14px 12px;
  border: 1px solid rgba(205, 232, 252, 0.85);
  border-radius: 4px;
  background: rgba(226, 242, 255, 0.52);
  box-shadow: inset 0 0 18px rgba(145, 206, 252, 0.42);
}
.ded-timeline {
  min-height: 0;
  margin: 0;
  padding: 0 2px 0 0;
  overflow-y: auto;
  list-style: none;
  color: #164387;
  scrollbar-width: thin;
  scrollbar-color: #8fb8db transparent;
}
.ded-timeline li {
  position: relative;
  margin-left: 6px;
  padding: 12px 10px 16px 18px;
  border-left: 1px solid #a9d2f1;
}
.ded-timeline li + li {
  margin-top: 10px;
}
.ded-timeline li::before {
  content: '';
  position: absolute;
  top: 20px;
  left: -5px;
  width: 9px;
  height: 9px;
  border-radius: 50%;
  background: #2371f7;
}
.ded-timeline li.is-current {
  border-radius: 0 4px 4px 0;
  background: rgba(151, 202, 250, 0.28);
}
.ded-timeline li.is-current::before {
  background: #ec9d00;
}
.ded-timeline strong,
.ded-timeline time {
  display: block;
}
.ded-timeline strong {
  font-size: 17px;
  line-height: 24px;
}
.ded-timeline time {
  margin-top: 4px;
  font-size: 14px;
  line-height: 20px;
}
.ded-timeline p {
  margin: 6px 0 0;
  font-size: 15px;
  line-height: 23px;
  overflow-wrap: anywhere;
}
.ded-timeline .ded-flow-contact {
  margin-top: 10px;
  font-weight: 600;
}
body.dark .ded-timeline {
  color: #d8ecff;
}
body.dark .ded-timeline li {
  border-color: #326395;
}

body.dark .ded-header h2,
body.dark .ded-subhead,
body.dark .ded-event-title,
body.dark .ded-event-time,
body.dark .ded-kv-row,
body.dark .ded-kv-row .k {
  color: #d8ecff;
}
body.dark .ded-info-card,
body.dark .ded-media-card,
body.dark .ded-flow-card,
body.dark .ded-kv-box {
  background: linear-gradient(180deg, rgba(14, 53, 98, 0.88), rgba(10, 42, 82, 0.85));
  border-color: #1b5a93;
  box-shadow: none;
}
</style>
