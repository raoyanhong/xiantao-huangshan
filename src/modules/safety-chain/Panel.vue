<template>
  <Teleport v-if="mounted" to="#stage">
    <div id="chain-panel-left" class="cp-topic-side">
      <PanelShell class="cp-topic-panel cp-ratio" style="--panel-ratio: 276" title="包保体系" body-class="cp-body cp-safetybody">
        <div class="cp-topic-body">
          <KpiGrid class="cp-topic-kpis" :items="viewData.package" :icons="SAFETY_KPI_ICONS" />
        </div>
      </PanelShell>

      <PanelShell class="cp-topic-panel cp-ratio" style="--panel-ratio: 276" title="年度检测" body-class="cp-body cp-safetybody">
        <div class="cp-topic-body">
          <AnnualSummary :items="annualSummary" />
        </div>
      </PanelShell>

      <PanelShell class="cp-topic-panel cp-ratio" style="--panel-ratio: 378" title="处置看板" body-class="cp-body cp-safetybody">
        <template #header-extra>
          <label class="cp-topic-pill is-select">
            <select v-model="disposalRange" aria-label="处置看板时间范围" :disabled="!HS_API_ENABLED">
              <option v-for="opt in INSPECTION_RANGE_OPTIONS" :key="opt.value" :value="opt.value">
                {{ opt.label }}
              </option>
            </select>
            <i class="cp-caret" />
          </label>
        </template>
        <div class="cp-topic-body">
          <DisposalBoard
            v-if="HS_API_ENABLED || apiData"
            :board="apiData?.disposal"
            :range-type="disposalRange"
            :revision="disposalRevision"
            :detail-open="eventOpen"
            @locate="onLocate"
            @select="onSelectEvent"
            @points="emit('disposal-points', $event)"
            @notify="emit('notify', $event)"
          />
          <p v-else role="status">{{ safetyLoading ? '正在加载演示处置看板…' : '演示数据加载失败' }}</p>
        </div>
      </PanelShell>
    </div>
  </Teleport>

  <div class="cp-topic-side">
    <PanelShell
      v-for="item in inspections"
      :key="item.dialog"
      class="cp-topic-panel cp-ratio"
      style="--panel-ratio: 310"
      :title="item.title"
      body-class="cp-body cp-safetybody"
    >
      <template #header-extra>
        <label class="cp-topic-pill is-select" :class="{ 'is-loading': panelLoading[item.dialog] }">
          <select
            :value="panelRanges[item.dialog]"
            :aria-label="`${item.title}时间范围`"
            @change="onRangeChange(item.dialog, $event)"
          >
            <option v-for="opt in INSPECTION_RANGE_OPTIONS" :key="opt.value" :value="opt.value">
              {{ opt.label }}
            </option>
          </select>
          <i class="cp-caret" />
        </label>
        <button class="cp-topic-more" type="button" @click="openDialog(item.dialog)">更多&gt;</button>
      </template>
      <div class="cp-topic-body">
        <InspectionCard :item="item" />
      </div>
    </PanelShell>

    <template v-if="mounted">
      <DetectionRecordsDialog :open="recordsOpen" :records="detectionRecords" @close="recordsOpen = false" />
      <MarketRecordsDialog :open="marketOpen" :records="marketRows" @close="marketOpen = false" />
      <BatchRecordsDialog :open="batchOpen" :records="batchRecords" @close="batchOpen = false" />
      <DisposalEventDialog
        :open="eventOpen"
        :event="selectedEvent"
        :board-row-index="boardRowIndex"
        @close="eventOpen = false"
        @updated="disposalRevision++"
        @notify="emit('notify', $event)"
      />
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { HS_API_ENABLED, type DetectionRangeType } from '@/api/hs-api'
import type { DisposalRow } from '@/api/modules/detection-disposals'
import KpiGrid from '@/components/data-widgets/KpiGrid.vue'
import PanelShell from '@/components/panel/PanelShell.vue'
import '@/styles/topic-panel.css'
import { INSPECTION_RANGE_OPTIONS, useSafetyChain, type InspectionKind } from './useSafetyChain'
import { SAFETY_KPI_ICONS } from './assets'
import { SAFETY_FIGMA_DATA } from './figmaData'
import type { InspectionOverview } from './types'
import AnnualSummary from './components/AnnualSummary.vue'
import DisposalBoard from './components/DisposalBoard.vue'
import InspectionCard from './components/InspectionCard.vue'
import DetectionRecordsDialog from './components/DetectionRecordsDialog.vue'
import MarketRecordsDialog from './components/MarketRecordsDialog.vue'
import BatchRecordsDialog from './components/BatchRecordsDialog.vue'
import DisposalEventDialog from './components/DisposalEventDialog.vue'
import { disposalCoordinates } from './disposal'

/** 本地快照供演示处置看板和右侧检测弹窗兜底。 */
const {
  data: apiData,
  loading: safetyLoading,
  detectionRecords,
  annualSummary,
  inspections,
  panelRanges,
  panelLoading,
  changePanelRange,
} = useSafetyChain()
const viewData = computed(() => SAFETY_FIGMA_DATA)

function onRangeChange(kind: InspectionKind, event: Event) {
  const select = event.target as HTMLSelectElement
  const option = INSPECTION_RANGE_OPTIONS.find(option => option.value === select.value)
  // 等统计数据返回后再更新下拉值，确保它与当前图表一致。
  select.value = panelRanges[kind]
  if (option) void changePanelRange(kind, option.value)
}

const mounted = ref(false)
onMounted(() => {
  mounted.value = true
})

const recordsOpen = ref(false)
const marketOpen = ref(false)
const batchOpen = ref(false)
const eventOpen = ref(false)
const disposalRange = ref<DetectionRangeType>('year')
const disposalRevision = ref(0)
const selectedEvent = ref<DisposalRow>()
const boardRowIndex = ref(-1)
const emit = defineEmits<{
  notify: [message: string]
  locate: [payload: { lon: number; lat: number; zoom: number; label: string }]
  'disposal-points': [rows: DisposalRow[]]
}>()

const batchRecords = computed(() => apiData.value?.batchRecords ?? [])

/** 来源市场短名：常量表以真实数据中的市场名称为键，未收录的名称直接显示全称 */
const MARKET_SHORT: Record<string, string> = {
  '江汉农产品大市场': '江汉',
  '江汉农产品大市场水产区': '水产区',
  '老农贸市场': '老农贸',
  '天鲜荟大洪集贸市场': '天鲜荟',
  '宏泰生活广场': '宏泰',
  '交通路市场': '交通路',
  '通海口镇大市场': '通海口',
  '袁市便民市场': '袁市',
  '陈场集贸大市场': '陈场',
  '西桥市场': '西桥',
  '谢湾集贸市场': '谢湾',
  '毛嘴向阳农贸市场': '毛嘴',
  '三伏潭镇集贸市场': '三伏潭',
  '小南便民服务点': '小南',
  '昌盛市场': '昌盛',
  '十一墩市场': '十一墩',
  '仙桃市郑场镇大居农贸商行': '郑场',
  '美佳洁市场': '美佳洁',
  '翰墨苑市场': '翰墨苑',
  '谢场集贸市场': '谢场',
  '胡场菜市场': '胡场',
  '沙嘴市场': '沙嘴',
  '新农贸大市场': '新农贸',
}

const marketRows = computed(() =>
  (apiData.value?.marketRecords ?? []).map(record => ({
    date: record.date,
    item: record.item,
    conclusion: record.conclusion,
    unit: record.unit,
    tester: record.tester,
    region: record.region,
    value: record.value,
    limit: record.limit,
    fastCar: record.fastCar,
    market: MARKET_SHORT[record.market] ?? record.market,
    marketFull: record.market,
  })),
)

function openDialog(kind: InspectionOverview['dialog']) {
  if (kind === 'detection') recordsOpen.value = true
  else if (kind === 'batch') batchOpen.value = true
  else marketOpen.value = true
}

function onLocate(row: DisposalRow) {
  const coordinates = disposalCoordinates(row)
  if (coordinates) emit('locate', { ...coordinates, zoom: 6000, label: row.eventTitle })
}

function onSelectEvent(row: DisposalRow, index = -1) {
  selectedEvent.value = row
  boardRowIndex.value = index
  eventOpen.value = true
}

defineExpose({ onSelectEvent })
</script>
