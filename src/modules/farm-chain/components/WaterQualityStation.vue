<template>
  <div class="wqs">
    <div class="wqs-meta">
      <div class="wqs-site" ref="siteRef">
        <button
          class="wqs-select"
          type="button"
          :aria-expanded="selectorOpen"
          aria-label="切换水质监测站"
          @click.stop="selectorOpen = !selectorOpen"
        >
          <b>{{ selectedDevice?.id || '暂无设备' }}</b><i class="wqs-caret" />
        </button>
        <span class="wqs-updated">{{ updateText }}</span>
        <div v-if="selectorOpen" class="wqs-options" @click.stop>
          <button
            v-for="device in data.devices"
            :key="device.key"
            type="button"
            :class="{ on: device.key === selectedDevice?.key }"
            @click="chooseDevice(device)"
          >
            {{ device.id }}
          </button>
        </div>
      </div>
      <MetricStrip :metrics="stationMetrics" />
    </div>

    <div class="wqs-hd">
      <i class="wqs-bar" aria-hidden="true" />
      <span>监测数据</span>
      <div class="wqs-views" role="group" aria-label="监测数据展示方式">
        <button type="button" :class="{ on: view === 'chart' }" :aria-pressed="view === 'chart'" @click="view = 'chart'">数据图</button>
        <button type="button" :class="{ on: view === 'table' }" :aria-pressed="view === 'table'" @click="view = 'table'">数据表</button>
      </div>
    </div>

    <div class="wqs-body">
      <div v-if="historyLoading" class="wqs-state">历史数据加载中…</div>
      <div v-else-if="historyError && !trendPoints.length" class="wqs-state">{{ historyError }}</div>
      <div v-else-if="!trendPoints.length" class="wqs-state">该时段暂无历史数据</div>
      <FarmTrendChart
        v-else-if="view === 'chart'"
        :points="trendPoints"
        :legend="WATER_LEGEND"
        :active-key="activeMetric"
        :standard="activeStandard"
        @select="key => activeMetric = key as WaterMetricKey"
      />
      <div v-else class="wqs-table">
        <div class="wqs-tr wqs-th">
          <span>时间</span><span>溶解氧</span><span>水温</span><span>PH</span><span>氨氮</span>
        </div>
        <div class="wqs-tbody">
          <div v-for="row in tableRows" :key="row.key" class="wqs-tr">
            <span>{{ row.time }}</span>
            <span>{{ row.dissolvedOxygen }}</span>
            <span>{{ row.waterTemperature }}</span>
            <span>{{ row.ph }}</span>
            <span>{{ row.ammoniaNitrogen }}</span>
          </div>
        </div>
      </div>
    </div>

    <WaterQualityDialog :open="dialogOpen" :data="data" @close="dialogOpen = false" />
    <WaterQualityDetailDialog
      v-if="detailDevice"
      :open="detailOpen"
      :device="detailDevice"
      @close="detailOpen = false"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import {
  getIotWaterQualityHistory,
  type WaterQualityHistoryResult,
} from '@/api/iot-water-quality'
import MetricStrip from './MetricStrip.vue'
import FarmTrendChart, { type FarmTrendPoint } from './FarmTrendChart.vue'
import WaterQualityDialog from './WaterQualityDialog.vue'
import WaterQualityDetailDialog from './WaterQualityDetailDialog.vue'
import { waterQualitySelection } from '../waterQualitySelection'
import { WATER_LEGEND, type FarmMetricItem, type FarmTone } from '../designTokens'
import {
  WATER_METRICS,
  type WaterMetricKey,
  type WaterQualityData,
  type WaterQualityDevice,
} from '../types'

const props = defineProps<{ data: WaterQualityData }>()
const emit = defineEmits<{
  locate: [payload: { lon: number; lat: number; zoom: number; label: string }]
  notify: [message: string]
}>()

interface StationMetric {
  key: WaterMetricKey
  label: string
  unit: string
  digits: number
  tone: FarmTone
}

/** 设计稿顺序与配色；数值仍取自物联接口 */
const STATION_METRICS: StationMetric[] = [
  { key: 'dissolvedOxygen', label: '溶解氧', unit: 'mg/l', digits: 2, tone: 'green' },
  { key: 'waterTemperature', label: '水温', unit: '℃', digits: 1, tone: 'red' },
  { key: 'ph', label: 'PH', unit: '', digits: 2, tone: 'blue' },
  { key: 'ammoniaNitrogen', label: '氨氮', unit: 'mg/l', digits: 2, tone: 'purple' },
]

const siteRef = ref<HTMLElement | null>(null)
const selectorOpen = ref(false)
const dialogOpen = ref(false)
const detailOpen = ref(false)
const detailDevice = ref<WaterQualityDevice | null>(null)
const selectedKey = ref('')
const view = ref<'chart' | 'table'>('chart')
const activeMetric = ref<WaterMetricKey>('dissolvedOxygen')
/** 当前指标的合格上下限：与 WATER_METRICS / pointColor 同源，传给折线图画标准虚线 */
const activeStandard = computed(() => {
  const meta = WATER_METRICS.find(item => item.key === activeMetric.value)
  return meta ? { min: meta.min, max: meta.max, unit: meta.unit } : undefined
})
const history = ref<WaterQualityHistoryResult | null>(null)
const historyLoading = ref(false)
const historyError = ref('')

const selectedDevice = computed(
  () => props.data.devices.find(device => device.key === selectedKey.value)
    ?? props.data.devices.find(device => device.hasData)
    ?? props.data.devices[0]
    ?? null,
)
const updateText = computed(() => {
  const time = selectedDevice.value?.sampledAt
  return time ? `更新 ${time.slice(-16)}` : '暂无上报'
})

const stationMetrics = computed<FarmMetricItem[]>(() => STATION_METRICS.map(meta => ({
  label: meta.label,
  value: metricText(meta),
  unit: meta.unit,
  tone: meta.tone,
})))

function metricText(meta: StationMetric): string {
  const value = selectedDevice.value?.[meta.key]
  return value == null ? '—' : value.toFixed(meta.digits)
}

const timeFormatter = new Intl.DateTimeFormat('zh-CN', {
  timeZone: 'Asia/Shanghai',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
})

function formatTime(ms: number): string {
  const parts = timeFormatter.formatToParts(new Date(ms))
  const value = (type: string) => parts.find(part => part.type === type)?.value ?? '00'
  return `${value('month')}-${value('day')} ${value('hour').replace(/^0/, '')}:${value('minute')}`
}

const trendPoints = computed<FarmTrendPoint[]>(() => {
  const series = history.value?.series.find(item => item.identifier === activeMetric.value)
  return (series?.points ?? []).map(point => ({ time: formatTime(point.time), value: point.value }))
})

function cell(value: number | null, digits: number): string {
  return value == null ? '—' : value.toFixed(digits)
}

const tableRows = computed(() => {
  const map = new Map<number, Record<string, string>>()
  for (const item of history.value?.items ?? []) {
    if (item.sourceTimeMs === null || !WATER_METRICS.some(metric => metric.key === item.identifier)) continue
    const row = map.get(item.sourceTimeMs) ?? {
      key: String(item.sourceTimeMs),
      time: formatTime(item.sourceTimeMs),
      dissolvedOxygen: '—',
      waterTemperature: '—',
      ph: '—',
      ammoniaNitrogen: '—',
    }
    const meta = STATION_METRICS.find(metric => metric.key === item.identifier)
    if (meta) row[meta.key] = cell(item.value, meta.digits)
    map.set(item.sourceTimeMs, row)
  }
  return [...map.values()].reverse().slice(0, 60)
})

let seq = 0
async function loadHistory(): Promise<void> {
  const device = selectedDevice.value
  if (!device?.key) return
  const current = ++seq
  const end = Date.now()
  historyLoading.value = true
  historyError.value = ''
  try {
    const result = await getIotWaterQualityHistory(device.key, end - 24 * 60 * 60 * 1000, end)
    if (current !== seq) return
    history.value = result
  } catch (error) {
    if (current !== seq) return
    history.value = null
    historyError.value = error instanceof Error ? error.message : '历史数据加载失败'
  } finally {
    if (current === seq) historyLoading.value = false
  }
}

function chooseDevice(device: WaterQualityDevice): void {
  selectorOpen.value = false
  if (device.key === selectedDevice.value?.key) return
  selectedKey.value = device.key
  view.value = 'chart'
  void loadHistory()
  if (device.longitude != null && device.latitude != null) {
    emit('locate', {
      lon: device.longitude,
      lat: device.latitude,
      zoom: 6000,
      label: `水质监测点 ${device.id}`,
    })
  } else {
    emit('notify', `${device.id} 无有效坐标，无法定位`)
  }
}

/** 地图水质点点击：同步选中该站并打开详情，保持原地图链路 */
watch(waterQualitySelection, device => {
  if (!device) return
  selectedKey.value = device.key
  detailDevice.value = device
  detailOpen.value = true
  waterQualitySelection.value = null
})

function onDocumentClick(event: MouseEvent): void {
  if (!selectorOpen.value) return
  if (siteRef.value && !siteRef.value.contains(event.target as Node)) selectorOpen.value = false
}

watch(
  () => props.data.devices.map(device => device.key).join(','),
  () => {
    if (!props.data.devices.some(device => device.key === selectedKey.value)) {
      selectedKey.value = props.data.devices[0]?.key ?? ''
      void loadHistory()
    }
  },
)

onMounted(() => {
  document.addEventListener('click', onDocumentClick)
  selectedKey.value = selectedDevice.value?.key ?? ''
  void loadHistory()
})

onBeforeUnmount(() => {
  document.removeEventListener('click', onDocumentClick)
  seq += 1
})

defineExpose({
  openAll: () => {
    dialogOpen.value = true
  },
})
</script>

<style scoped>
.wqs {
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
}
.wqs-meta {
  flex: none;
  box-sizing: border-box;
  padding: 10px 12px 12px;
  border-radius: 4px;
  background: linear-gradient(91.86deg, rgba(254, 254, 255, 0.88) -10.11%, rgba(220, 238, 255, 0.78) 107.13%);
}
.wqs-site {
  position: relative;
  flex: none;
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 10px;
}
.wqs-select {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  border: 0;
  background: transparent;
  padding: 0;
  font-family: inherit;
  font-size: 18px;
  color: #164387;
  cursor: pointer;
}
.wqs-select b { font-weight: 700; }
.wqs-caret {
  width: 0;
  height: 0;
  border-left: 6px solid transparent;
  border-right: 6px solid transparent;
  border-top: 8px solid #2371f7;
}
.wqs-updated {
  margin-left: auto;
  font-size: 16px;
  color: #4b83b4;
  white-space: nowrap;
}
.wqs-options {
  position: absolute;
  z-index: 40;
  top: calc(100% + 4px);
  left: 0;
  min-width: 180px;
  max-height: 220px;
  overflow: auto;
  padding: 4px;
  border: 1px solid #2e86d8;
  border-radius: 6px;
  background: #fff;
  box-shadow: 0 6px 18px #0a4f8a33;
}
.wqs-options button {
  display: block;
  width: 100%;
  border: 0;
  border-radius: 4px;
  background: transparent;
  padding: 4px 8px;
  font-family: inherit;
  font-size: 16px;
  line-height: 22px;
  color: #164387;
  text-align: left;
  cursor: pointer;
}
.wqs-options button:hover,
.wqs-options button.on { background: #d8eeff; }
.wqs-hd {
  flex: none;
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 10px 0 6px;
}
.wqs-bar {
  flex: none;
  width: 5px;
  height: 20px;
  border-radius: 2px;
  background: #2371f7;
}
.wqs-hd > span {
  font-size: 18px;
  font-weight: 700;
  color: #164387;
}
.wqs-views {
  display: flex;
  margin-left: auto;
}
.wqs-views button {
  position: relative;
  border: 1px solid #8fc7e8;
  background: #ffffffcc;
  padding: 0 14px;
  font-family: inherit;
  font-size: 16px;
  line-height: 28px;
  color: #164387;
  cursor: pointer;
}
.wqs-views button:first-child { border-radius: 4px 0 0 4px; }
.wqs-views button:last-child { border-radius: 0 4px 4px 0; margin-left: -1px; }
.wqs-views button.on {
  border-color: #EAF6FF;
  background: linear-gradient(180deg, #7AB7FF 0%, #2B76E8 100%);
  color: #fff;
}
.wqs-views button.on::after {
  content: '';
  position: absolute;
  left: 0;
  right: 0;
  bottom: -1px;
  height: 3px;
  border-radius: 1px;
  background: #ffcf3f;
}
.wqs-body {
  flex: 1 1 auto;
  min-height: 0;
  overflow: hidden;
}
.wqs-state {
  box-sizing: border-box;
  height: 100%;
  display: grid;
  place-items: center;
  font-size: 16px;
  color: #4b83b4;
  border: 1px dashed #8fc7e8aa;
  border-radius: 6px;
}
/* 数据表样式与种苗繁育「繁育主力方阵」一致：蓝框 + 无底色表头 + 渐变浅蓝数据区 + 深蓝字 */
.wqs-table {
  box-sizing: border-box;
  height: 100%;
  display: flex;
  flex-direction: column;
  border: 1px solid #8DCEFF;
  border-radius: 4px;
  overflow: hidden;
}
.wqs-tr {
  display: grid;
  grid-template-columns: 1.4fr repeat(4, 1fr);
  align-items: center;
  min-height: 28px;
  padding: 10px;
  font-size: 16px;
  line-height: 22px;
  color: #164387;
}
.wqs-tr span { text-align: center; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.wqs-tr span:first-child { text-align: left; }
.wqs-th {
  flex: none;
  border-bottom: 1px solid #8FC7E888;
  font-weight: 700;
}
.wqs-tbody {
  flex: 1;
  min-height: 0;
  overflow: auto;
  background: linear-gradient(91.86deg, rgba(254, 254, 255, 0.88) -10.11%, rgba(220, 238, 255, 0.78) 107.13%);
  scrollbar-width: thin;
  scrollbar-color: #8FC7E855 transparent;
}
.wqs-tbody::-webkit-scrollbar { width: 4px; }
.wqs-tbody::-webkit-scrollbar-thumb { background: #8FC7E855; border-radius: 2px; }
.wqs-tbody .wqs-tr { border-bottom: 1px solid #EAF6FF; }
.wqs-tbody .wqs-tr:last-child { border-bottom: 0; }
body.dark .wqs-select,
body.dark .wqs-hd > span,
body.dark .wqs-tr { color: #d8ecff; }
body.dark .wqs-updated { color: #8fbee4; }
body.dark .wqs-options { background: #0b2e57; border-color: #7fdbff; }
body.dark .wqs-options button { color: #d7ecff; }
body.dark .wqs-table { border-color: #1B5A93; }
body.dark .wqs-th {
  background: linear-gradient(90deg, #0D3A6B, #123F6E);
  border-bottom-color: #2F7FC2;
}
body.dark .wqs-tbody {
  background: linear-gradient(91.86deg, #0B2E57dd, #082646cc);
  scrollbar-color: #3E6F9F88 transparent;
}
body.dark .wqs-tbody::-webkit-scrollbar-thumb { background: #3E6F9F88; }
body.dark .wqs-views button { background: #0a2a52cc; border-color: #1b5a93; color: #bfe7ff; }
body.dark .wqs-views button.on { background: linear-gradient(#2e86d8, #0a4f8a); color: #fff; }
</style>
