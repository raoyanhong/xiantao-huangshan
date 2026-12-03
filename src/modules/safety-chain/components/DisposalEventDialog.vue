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
    :close-on-click-modal="!busy && !completing"
    :close-on-press-escape="!busy && !completing"
    modal-class="ded-mask"
    :aria-label="heading"
  >
    <div class="ded-shell">
      <div class="ded-header">
        <span class="ded-diamond"><i /></span>
        <h2>{{ heading }}</h2>
        <button class="ded-close" type="button" aria-label="关闭" :disabled="Boolean(busy) || completing" @click="visible = false">✕</button>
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
            <div class="ded-event-head">
              <div class="ded-event-summary">
                <div class="ded-event-title" :title="detail.title">{{ detail.title }}</div>
                <div class="ded-event-time">{{ detail.time }}<template v-if="remoteDetail?.sourceTypeName"> · {{ remoteDetail.sourceTypeName }}</template></div>
              </div>
              <button ref="actionButton" v-if="actionLabel" class="ded-primary" type="button" :disabled="Boolean(busy)" @click="onAction">
                {{ busy || actionLabel }}
              </button>
            </div>
            <p v-if="actionError && !completing" class="ded-action-error" role="alert">{{ actionError }}</p>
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
            <VideoWall v-if="open && showLiveMedia" :key="event?.id" embedded>
              <template v-if="eventStatus === '处理中'" #history="{ active }">
                <DisposalHistoryVideos :active="active" label="历史视频" />
              </template>
            </VideoWall>
            <div v-else-if="open && eventStatus === '已办结'" class="ded-completed-media">
              <div class="cp-media-tabs" role="tablist" aria-label="归档媒体类型">
                <button type="button" class="cp-video-tab" role="tab" :aria-selected="completedTab === 'photo'" @click="completedTab = 'photo'">图片</button>
                <button type="button" class="cp-video-tab" role="tab" :aria-selected="completedTab === 'video'" @click="completedTab = 'video'">视频</button>
              </div>
              <div v-if="completedTab === 'photo'" class="ded-media-photos" role="tabpanel" aria-label="图片">
                <img v-for="(photo, index) in displayedPhotos" :key="photo" :src="photo" :alt="`已办结照片 ${index + 1}`" />
                <p v-if="!displayedPhotos.length" class="ded-state">暂无图片</p>
              </div>
              <DisposalHistoryVideos :key="event?.id" :active="completedTab === 'video'" label="视频" />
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
              <li v-for="(step, index) in flow" :key="index" :class="`is-${step.phase}`" :aria-current="step.phase === 'current' ? 'step' : undefined">
                <strong>{{ step.tag }}</strong>
                <time v-if="step.time">{{ step.time }}</time>
                <p v-if="step.content">{{ step.content }}</p>
                <p v-if="step.contact" class="ded-flow-contact" title="包保人示例姓名">包保人：{{ step.contact }}</p>
                <p v-if="step.operator">办理人：{{ step.operator }}</p>
                <ul v-if="step.attachments?.length || (index === flow.length - 1 && archivedAttachments.length)" class="ded-attachments">
                  <li v-for="(url, fileIndex) in step.attachments?.length ? step.attachments : archivedAttachments" :key="url">
                    <a :href="url" target="_blank" rel="noopener noreferrer">查看附件 {{ fileIndex + 1 }}</a>
                  </li>
                </ul>
              </li>
            </ol>
          </div>
        </div>
      </div>
    </div>
  </el-dialog>
  <el-dialog
    :model-value="completing && open"
    class="xt-dialog ded-dialog ded-completion-dialog"
    width="520px"
    append-to="#stage"
    align-center
    destroy-on-close
    :lock-scroll="false"
    :z-index="110"
    :show-close="false"
    :close-on-click-modal="false"
    :close-on-press-escape="!busy"
    modal-class="ded-mask"
    aria-label="办结事件"
    @update:model-value="!$event && closeCompletion()"
  >
    <div class="ded-header">
      <span class="ded-diamond"><i /></span>
      <h2>办结事件</h2>
      <button class="ded-close" type="button" aria-label="关闭办结表单" :disabled="Boolean(busy)" @click="closeCompletion">✕</button>
    </div>
    <DisposalCompletionForm :busy="busy" :error="actionError" @cancel="closeCompletion" @submit="onComplete" />
  </el-dialog>
</template>
<script setup lang="ts">
import { computed, nextTick, ref, toRaw, watch } from 'vue'
import { HS_API_ENABLED, HsApiError } from '@/api/hs-api'
import { getDisposal, getDisposalProcess, type DisposalDetail, type DisposalRow } from '@/api/modules/detection-disposals'
import VideoWall from '@/modules/farm-chain/components/VideoWall.vue'
import DisposalHistoryVideos from './DisposalHistoryVideos.vue'
import { SAFETY_FIGMA_DATA, type DisposalEventDetail } from '../figmaData'
import { disposalTime } from '../disposal'
import { buildDisposalFlow, disposalAttachmentLinks } from '../disposal-flow'
import { pickCompletedPhotos } from '../disposal-photos'
import DisposalCompletionForm from './DisposalCompletionForm.vue'
import { useDisposalActions } from './useDisposalActions'
import '@/styles/embedded-media-tabs.css'
const props = defineProps<{
  open: boolean
  event?: DisposalRow
  boardRowIndex?: number
}>()
const emit = defineEmits<{
  close: []
  updated: []
  notify: [message: string]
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
const actionButton = ref<HTMLButtonElement>()
const demoDetail = SAFETY_FIGMA_DATA.disposalEvent
const isDemo = computed(() => Boolean(props.event && props.event.id < 0 && props.event.eventTitle === demoDetail.title))
const eventStatus = computed(() => remoteDetail.value?.disposalStatus ?? props.event?.disposalStatus)
const heading = computed(() => `${eventStatus.value ?? '处置'}事件`)
const actionLabel = computed(() => {
  if (!HS_API_ENABLED || !remoteDetail.value || remoteDetail.value.id < 0) return ''
  if (eventStatus.value === '待处理') return '处置'
  if (eventStatus.value === '处理中') return '办结'
  return ''
})
const { completing, busy, error: actionError, reset, openCompletion, start, complete } = useDisposalActions(
  updated => {
    emit('updated')
    if (!props.open || props.event?.id !== updated.id) return
    remoteDetail.value = { ...remoteDetail.value, ...updated }
    emit('notify', updated.disposalStatus === '已办结' ? '事件已办结' : '事件已转为处理中')
  },
  () => {
    const event = props.event
    if (!event) return
    // 仅在后端确认状态已改变后更新详情，保留仍可提交的办结表单。
    void getDisposal(event.id).then(updated => {
      if (!props.open || props.event !== event || updated.disposalStatus === eventStatus.value) return
      reset()
      retry.value++
      emit('updated')
      emit('notify', '事件状态已更新')
    }).catch(() => {})
  },
)
const archivedAttachments = computed(() => disposalAttachmentLinks(remoteDetail.value?.handleImages))
const displayedPhotos = computed(() => archivedAttachments.value.length
  ? archivedAttachments.value.filter(url => !/\.pdf(?:[?#]|$)/i.test(url))
  : completedPhotos.value)

function onAction() {
  const event = remoteDetail.value
  if (!event || busy.value) return
  if (event.disposalStatus === '待处理') void start(event.id)
  if (event.disposalStatus === '处理中') openCompletion()
}

function onComplete(result: string, files: File[]) {
  const event = remoteDetail.value
  if (event?.disposalStatus === '处理中') void complete(event.id, result, files)
}

function closeCompletion() {
  if (busy.value) return
  reset()
  void nextTick(() => actionButton.value?.focus())
}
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
  reset()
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
    if (!current) return
    remoteDetail.value = response
    // 历史详情可能只有原始流程字段，读取独立流程接口以补齐节点和归档附件。
    void getDisposalProcess(event.id).then(process => {
      if (!current || toRaw(remoteDetail.value) !== response) return
      remoteDetail.value = {
        ...response,
        processNodes: process.nodes?.length ? process.nodes : response.processNodes,
        handleImages: process.handleImages?.length ? process.handleImages : response.handleImages,
      }
    }).catch(() => {})
  } catch (failure) {
    if (current) {
      retryable.value = !(failure instanceof HsApiError && failure.status === 404)
      error.value = retryable.value ? '处置事件详情加载失败' : '该处置事件已不存在'
    }
  } finally {
    if (current) loading.value = false
  }
})

watch([() => props.open, () => props.event?.id, eventStatus, () => props.boardRowIndex], ([open, id, status, boardRowIndex]) => {
  completedTab.value = 'photo'
  completedPhotos.value = open && id !== undefined && status === '已办结' ? pickCompletedPhotos(boardRowIndex) : []
})
</script>

<style src="./disposal-dialog.css"></style>

<style scoped src="./disposal-event.css"></style>
