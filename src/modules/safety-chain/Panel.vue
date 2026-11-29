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
          <AnnualSummary :items="viewData.annualSummary" />
        </div>
      </PanelShell>

      <PanelShell class="cp-topic-panel cp-ratio" style="--panel-ratio: 378" title="处置看板" body-class="cp-body cp-safetybody">
        <div class="cp-topic-body">
          <DisposalBoard :board="viewData.disposal" @more="recordsOpen = true" @locate="onLocate" @select="onSelectEvent" />
        </div>
      </PanelShell>
    </div>
  </Teleport>

  <div class="cp-topic-side">
    <PanelShell
      v-for="item in viewData.inspections"
      :key="item.title"
      class="cp-topic-panel cp-ratio"
      style="--panel-ratio: 310"
      :title="item.title"
      body-class="cp-body cp-safetybody"
    >
      <template #header-extra>
        <span class="cp-topic-pill">近7天 <i class="cp-caret" /></span>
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
        :event-title="selectedEventTitle"
        :detail="viewData.disposalEvent"
        @close="eventOpen = false"
      />
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import KpiGrid from '@/components/data-widgets/KpiGrid.vue'
import PanelShell from '@/components/panel/PanelShell.vue'
import '@/styles/topic-panel.css'
import { useSafetyChain } from './useSafetyChain'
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

/** 保留真实接口与明细弹窗数据口子；面板展示以 Figma 终稿静态数据为主 */
const { data: apiData, detectionRecords } = useSafetyChain()
const viewData = computed(() => SAFETY_FIGMA_DATA)

const mounted = ref(false)
onMounted(() => {
  mounted.value = true
})

const recordsOpen = ref(false)
const marketOpen = ref(false)
const batchOpen = ref(false)
const eventOpen = ref(false)
const selectedEventTitle = ref('')
const emit = defineEmits<{ notify: [message: string] }>()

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

function onLocate(text: string) {
  emit('notify', `${text} · 地图定位入口，演示环境待接入`)
}

function onSelectEvent(text: string) {
  selectedEventTitle.value = text
  eventOpen.value = true
}
</script>
