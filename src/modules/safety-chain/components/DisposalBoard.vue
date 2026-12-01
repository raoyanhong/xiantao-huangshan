<template>
  <div class="cp-disposal">
    <div class="cp-topic-stats" role="group" aria-label="处置状态">
      <button
        v-for="group in DISPOSAL_STATES"
        :key="group.status"
        type="button"
        class="cp-topic-stat"
        :class="`tone-${group.tone}`"
        :aria-pressed="group.status === active.status"
        @click="active = group"
      >
        <span>{{ group.label }}</span>
        <b>{{ countOf(group) }}<small>条</small></b>
      </button>
    </div>
    <BlockTitle class="topic-block-title" :title="active.label">
      <template #action>
        <div class="cp-disposal-actions">
          <button v-if="statsFailed" class="cp-topic-more" type="button" @click="statsRetry++">重试统计</button>
          <button
            v-if="remote"
            class="cp-topic-more"
            type="button"
            :aria-pressed="showPoints"
            @click="showPoints = !showPoints"
          >{{ showPoints ? '隐藏点位' : '地图点位' }}</button>
          <button class="cp-topic-more" type="button" @click="moreOpen = true">更多&gt;</button>
        </div>
      </template>
    </BlockTitle>
    <div ref="previewList" class="cp-disposal-rows" :tabindex="previewRows.length ? 0 : undefined" role="region" :aria-label="`${active.label}事件预览`">
      <div v-if="previewRows.length" class="cp-disposal-track">
        <div v-for="(row, index) in previewRows" :key="row.id" class="cp-disposal-row">
          <button class="nm" type="button" :title="row.eventTitle" @click="emit('select', row, index)">{{ row.eventTitle }}</button>
          <button
            type="button"
            :disabled="!disposalCoordinates(row)"
            :title="disposalCoordinates(row) ? '地图定位' : '暂无定位坐标'"
            @click="emit('locate', row)"
          >地图定位</button>
        </div>
      </div>
      <p v-if="loading" class="cp-disposal-empty" role="status">正在加载处置事件…</p>
      <p v-else-if="failed" class="cp-disposal-empty" role="status">
        明细加载失败 <button class="cp-topic-more" type="button" @click="retry++">重试</button>
      </p>
      <p v-else-if="!previewRows.length" class="cp-disposal-empty" role="status">{{ emptyMessage }}</p>
    </div>
    <DisposalRecordsDialog
      v-model="moreOpen"
      :status="active.label"
      :range-type="rangeType"
      :revision="revision"
      :demo-rows="demoRows"
      :remote="remote"
      @select="selectFromRecords"
      @locate="moreOpen = false; emit('locate', $event)"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { startVerticalStepScroll } from '@/composables/useVerticalStepScroll'
import { HS_API_ENABLED, type DetectionRangeType } from '@/api/hs-api'
import {
  getDisposalOverview, getDisposalPoints, getDisposals, type DisposalOverview, type DisposalRow,
} from '@/api/modules/detection-disposals'
import BlockTitle from '@/components/panel/BlockTitle.vue'
import type { DisposalBoard } from '../types'
import { DISPOSAL_STATES, disposalCoordinates } from '../disposal'
import DisposalRecordsDialog from './DisposalRecordsDialog.vue'

type StatusCard = typeof DISPOSAL_STATES[number]

const props = defineProps<{
  board?: DisposalBoard
  detailOpen?: boolean
  rangeType: DetectionRangeType
  revision: number
}>()
const emit = defineEmits<{
  locate: [row: DisposalRow]
  select: [row: DisposalRow, boardRowIndex: number]
  points: [rows: DisposalRow[]]
  notify: [message: string]
}>()

const remote = HS_API_ENABLED
const active = ref<StatusCard>(DISPOSAL_STATES[0])
const moreOpen = ref(false)
const showPoints = ref(false)
const stats = ref<DisposalOverview>()
const statsFailed = ref(false)
const statsRetry = ref(0)
const rows = ref<DisposalRow[]>([])
const loading = ref(false)
const failed = ref(false)
const retry = ref(0)
const previewList = ref<HTMLElement>()
const PREVIEW_SIZE = 10

const demoGroup = computed(() => props.board?.groups.find(group => group.status === active.value.status))
const demoRows = computed(() => (demoGroup.value?.rows ?? []).map((eventTitle, index) => ({
  id: -index - 1, eventTitle, disposalStatus: active.value.label,
})))
const previewRows = computed(() => remote ? rows.value : demoRows.value.slice(0, PREVIEW_SIZE))
const emptyMessage = computed(() => remote || demoGroup.value?.rows
  ? `暂无${active.value.label}记录`
  : `${active.value.label}演示明细暂未提供`)

function selectFromRecords(row: DisposalRow) {
  // 筛选和翻页会改变明细行号，固定图片仍以看板记录的顺序为准。
  const boardRowIndex = previewRows.value.findIndex(item => item.id === row.id)
  emit('select', row, boardRowIndex)
}

function countOf(group: StatusCard) {
  if (remote) return stats.value?.[group.count]?.toLocaleString('en-US') ?? '—'
  return props.board?.groups.find(item => item.status === group.status)?.value ?? '—'
}

watch([() => props.rangeType, () => props.revision, statsRetry], async ([rangeType, revision], previous, onCleanup) => {
  if (!remote) return
  let current = true
  onCleanup(() => { current = false })
  if (rangeType !== previous[0] || revision !== previous[1]) stats.value = undefined
  statsFailed.value = false
  try {
    const result = await getDisposalOverview({ rangeType })
    if (current) stats.value = result
  } catch {
    if (current) statsFailed.value = true
  }
}, { immediate: true })

// 切换状态时从首条开始，鼠标悬停、键盘操作或打开弹窗时暂停轮播。
watch([previewList, previewRows], ([list, preview], _, onCleanup) => {
  if (!list) return
  list.scrollTop = 0
  if (preview.length < 2 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  onCleanup(startVerticalStepScroll(list, 2400, 2400, {
    repeatedTrack: false,
    paused: () => moreOpen.value || Boolean(props.detailOpen),
  }))
}, { flush: 'post' })

// 状态切换时立即清空上个状态的明细，迟到的响应直接丢弃。
watch([active, () => props.rangeType, () => props.revision, retry], async ([group, rangeType], _, onCleanup) => {
  if (!remote) return
  let current = true
  onCleanup(() => { current = false })
  rows.value = []
  loading.value = true
  failed.value = false
  try {
    const result = await getDisposals({ disposalStatus: group.label, rangeType, page: 1, pageSize: PREVIEW_SIZE })
    if (current) rows.value = result.list
  } catch {
    if (current) failed.value = true
  } finally {
    if (current) loading.value = false
  }
}, { immediate: true, flush: 'sync' })

watch([showPoints, active, () => props.rangeType, () => props.revision], async ([enabled, group, rangeType], _, onCleanup) => {
  emit('points', [])
  if (!enabled) return
  let current = true
  onCleanup(() => { current = false })
  try {
    const points = await getDisposalPoints({ disposalStatus: group.label, rangeType })
    if (current) {
      emit('points', points)
      if (!points.length) emit('notify', '当前状态暂无可定位的处置事件')
    }
  } catch {
    if (current) {
      showPoints.value = false
      emit('notify', '处置点位加载失败，请重试')
    }
  }
}, { flush: 'sync' })
</script>

<style scoped src="./disposal-board.css"></style>
