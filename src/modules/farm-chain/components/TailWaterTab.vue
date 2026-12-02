<template>
  <div class="twm" :class="{ 'twm-fixed': fixedDevice }">
    <div class="twm-meta">
      <div ref="siteRef" class="twm-site">
        <b v-if="fixedDevice" class="twm-site-name">{{ fixedDevice.name }}</b>
        <button
          v-else
          class="twm-select-btn"
          type="button"
          :aria-expanded="selectorOpen"
          aria-label="切换尾水村站"
          @click.stop="toggleSelector"
        >
          <b>{{ currentDevice?.name ?? deviceTip }}</b><i class="twm-caret" />
        </button>
        <span class="twm-updated">{{ latest?.time ? `更新 ${formatAxisTime(latest.time)}` : '等待数据' }}</span>

        <div v-if="selectorOpen" class="twm-select" @click.stop>
          <div v-for="group in townGroups" :key="group.town" class="twm-group">
            <em>{{ group.town }}</em>
            <button
              v-for="device in group.devices"
              :key="device.id"
              type="button"
              class="twm-opt"
              :class="{ on: device.id === currentId }"
              @click="selectDevice(device)"
            >
              {{ device.name }}
            </button>
          </div>
        </div>
      </div>
      <MetricStrip :metrics="tailMetrics" />
    </div>

    <div class="twm-hd">
      <i class="twm-bar" aria-hidden="true" />
      <span>监测数据</span>
      <div class="twm-views" role="group" aria-label="监测数据展示方式">
        <button type="button" :class="{ on: view === 'chart' }" :aria-pressed="view === 'chart'" @click="view = 'chart'">数据图</button>
        <button type="button" :class="{ on: view === 'table' }" :aria-pressed="view === 'table'" @click="view = 'table'">数据表</button>
      </div>
    </div>

    <div class="twm-body" :class="{ 'is-table': showTable }">
      <div v-if="historyLoading" class="twm-state">历史数据加载中…</div>
      <div v-else-if="historyError && !historyRows.length" class="twm-state">数据获取失败</div>
      <div v-else-if="!historyRows.length" class="twm-state">该时段暂无历史数据</div>
      <FarmTrendChart
        v-else-if="view === 'chart'"
        :points="trendPoints"
        :legend="TAIL_LEGEND"
        :active-key="activeMetric"
        :standard="activeStandard"
        @select="key => activeMetric = key as TailMetricKey"
      />
      <div v-else class="twm-table">
        <div class="twm-tr twm-th">
          <span>时间</span><span>溶解氧</span><span>水温</span><span>PH</span><span>氨氮</span><span>浊度</span>
        </div>
        <div class="twm-tbody">
          <div v-for="row in pageRows" :key="row.time" class="twm-tr">
            <span>{{ formatAxisTime(row.time) }}</span>
            <span v-for="metric in TAIL_METRICS" :key="metric.key" :class="{ on: metric.key === activeMetric }">
              {{ cell(row, metric) }}
            </span>
          </div>
        </div>
        <div class="twm-pager">
          <Pager
            :page="page"
            :total="historyRows.length"
            :page-size="PAGE_SIZE"
            :span="3"
            label="尾水监测数据分页"
            @change="page = $event"
          >
            <template #prefix>
              <em>{{ page }} / {{ pageCount }} 页 · 共 {{ historyRows.length }} 条</em>
            </template>
          </Pager>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import {
  TAIL_METRICS,
  emptyTailValues,
  fetchDeviceHistory,
  fetchDeviceLatest,
  type TailDevice,
  type TailHistoryRow,
  type TailLatestReading,
  type TailMetricKey,
  type TailMetricMeta,
  type TailValues,
} from '@/api/iot-tailwater'
import Pager from '@/components/data-widgets/Pager.vue'
import MetricStrip from './MetricStrip.vue'
import FarmTrendChart, { type FarmTrendPoint } from './FarmTrendChart.vue'
import { tailWaterSelection } from '../tailWaterSelection'
import { useTailDevices } from '../useTailDevices'
import { TAIL_LEGEND, type FarmMetricItem, type FarmTone } from '../designTokens'

/** 设计稿展示口径：PH 大写、单位按设计稿、配色按指标 */
const DISPLAY: Record<TailMetricKey, { label: string; unit: string; tone: FarmTone }> = {
  dissolvedOxygen: { label: '溶解氧', unit: 'mg/l', tone: 'green' },
  waterTemperature: { label: '水温', unit: '℃', tone: 'red' },
  ph: { label: 'PH', unit: '', tone: 'blue' },
  ammoniaNitrogen: { label: '氨氮', unit: 'mg/l', tone: 'purple' },
  turbidity: { label: '浊度', unit: 'ntu', tone: 'orange' },
}

const props = defineProps<{ fixedDevice?: Pick<TailDevice, 'id' | 'name'> }>()

const { devices, loading: devicesLoading, error: devicesError, ensureLoaded } = useTailDevices()

const currentId = ref<number | null>(null)
const currentDevice = computed(
  () => devices.value.find(device => device.id === currentId.value) ?? devices.value[0] ?? null,
)
const deviceTip = computed(() => {
  if (devicesLoading.value) return '设备加载中…'
  return devicesError.value ? '设备加载失败' : '暂无设备'
})

const latest = ref<TailLatestReading | null>(null)
const latestValues = computed<TailValues>(() => latest.value?.values ?? emptyTailValues())

const siteRef = ref<HTMLElement | null>(null)
const selectorOpen = ref(false)
const view = ref<'chart' | 'table'>('chart')
const activeMetric = ref<TailMetricKey>('dissolvedOxygen')
/** 当前指标的排放标准上下限：口径来自 TAIL_METRICS，传给折线图画标准虚线 */
const activeStandard = computed(() => {
  const meta = TAIL_METRICS.find(item => item.key === activeMetric.value)
  return meta ? { min: meta.standardMin, max: meta.standardMax, unit: meta.unit } : undefined
})
const rangeStart = ref<Date | null>(new Date(Date.now() - 24 * 60 * 60 * 1000))
const rangeEnd = ref<Date | null>(new Date())
const historyRows = ref<TailHistoryRow[]>([])
const historyLoading = ref(false)
const historyError = ref('')

const PAGE_SIZE = 20
const page = ref(1)
const tableRows = computed(() => [...historyRows.value].reverse())
const pageCount = computed(() => Math.max(1, Math.ceil(tableRows.value.length / PAGE_SIZE)))
const pageRows = computed(() =>
  tableRows.value.slice((page.value - 1) * PAGE_SIZE, page.value * PAGE_SIZE),
)
const showTable = computed(
  () => view.value === 'table' && historyRows.value.length > 0 && !historyError.value,
)

const tailMetrics = computed<FarmMetricItem[]>(() => TAIL_METRICS.map(meta => ({
  label: DISPLAY[meta.key].label,
  value: metricText(meta),
  unit: DISPLAY[meta.key].unit,
  tone: DISPLAY[meta.key].tone,
})))

const trendPoints = computed<FarmTrendPoint[]>(() => historyRows.value.map(row => ({
  time: formatAxisTime(row.time),
  value: row.values[activeMetric.value],
})))

const townGroups = computed(() => {
  const groups: Array<{ town: string; devices: TailDevice[] }> = []
  for (const device of devices.value) {
    const group = groups.find(item => item.town === device.town)
    if (group) group.devices.push(device)
    else groups.push({ town: device.town, devices: [device] })
  }
  return groups
})

/** 11-26 09:30 → 11-26 9:30，与设计稿轴标签一致 */
function formatAxisTime(value: string): string {
  return value.slice(5, 16).replace(' 0', ' ')
}

function metricValue(key: TailMetricKey): number | null {
  return latestValues.value[key]
}

function metricText(metric: TailMetricMeta): string {
  const value = metricValue(metric.key)
  return value == null ? '—' : value.toFixed(metric.digits)
}

function cell(row: TailHistoryRow, metric: TailMetricMeta): string {
  const value = row.values[metric.key]
  return value == null ? '—' : value.toFixed(metric.digits)
}

function resetRange(): void {
  const now = new Date()
  rangeEnd.value = now
  rangeStart.value = new Date(now.getTime() - 24 * 60 * 60 * 1000)
}

let latestSeq = 0
async function loadLatest(deviceId: number): Promise<void> {
  const seq = ++latestSeq
  try {
    const reading = await fetchDeviceLatest(deviceId)
    if (seq !== latestSeq) return
    latest.value = reading
  } catch {
    if (seq !== latestSeq) return
    latest.value = null
  }
}

let historySeq = 0
async function loadHistory(deviceId: number, from: Date, to: Date): Promise<void> {
  const seq = ++historySeq
  historyLoading.value = true
  historyError.value = ''
  try {
    const result = await fetchDeviceHistory(deviceId, from, to)
    if (seq !== historySeq) return
    historyRows.value = result.rows
    page.value = 1
  } catch (error) {
    if (seq !== historySeq) return
    historyRows.value = []
    historyError.value = error instanceof Error ? error.message : '历史数据加载失败'
  } finally {
    if (seq === historySeq) historyLoading.value = false
  }
}

async function toggleSelector(): Promise<void> {
  if (!devices.value.length) {
    await ensureLoaded()
    selectorOpen.value = devices.value.length > 0
    return
  }
  // 打开时静默刷新，平台新增设备无需刷新页面
  void ensureLoaded()
  selectorOpen.value = !selectorOpen.value
}

function selectDevice(device: Pick<TailDevice, 'id'>): void {
  selectorOpen.value = false
  if (device.id === currentId.value) return
  currentId.value = device.id
  latest.value = null
  view.value = 'chart'
  resetRange()
  void loadLatest(device.id)
  if (rangeStart.value && rangeEnd.value) void loadHistory(device.id, rangeStart.value, rangeEnd.value)
}

/** 地图尾水点位点击 → 右侧页签切到该村站 */
watch(
  () => tailWaterSelection.value?.nonce,
  async () => {
    const id = tailWaterSelection.value?.deviceId
    if (props.fixedDevice || id === undefined) return
    await ensureLoaded()
    if (id === currentId.value) return
    const device = devices.value.find(item => item.id === id)
    if (device) selectDevice(device)
  },
)

function onDocumentClick(event: MouseEvent): void {
  if (!selectorOpen.value) return
  if (siteRef.value && !siteRef.value.contains(event.target as Node)) selectorOpen.value = false
}

/** 首次进入：地图带过来的选中项优先，否则默认第一台 */
async function initDevice(): Promise<void> {
  await ensureLoaded()
  const preferredId = tailWaterSelection.value?.deviceId
  const target =
    devices.value.find(item => item.id === preferredId) ?? devices.value[0] ?? null
  if (!target) return
  currentId.value = target.id
  resetRange()
  void loadLatest(target.id)
  if (rangeStart.value && rangeEnd.value) {
    void loadHistory(target.id, rangeStart.value, rangeEnd.value)
  }
}

onMounted(() => {
  // 绑定养殖户时直接请求指定设备，跳过站点列表和地图选中状态。
  if (props.fixedDevice) {
    selectDevice(props.fixedDevice)
    return
  }
  document.addEventListener('click', onDocumentClick)
  void initDevice()
})

onBeforeUnmount(() => {
  document.removeEventListener('click', onDocumentClick)
})
</script>

<style scoped>
.twm {
  position: relative;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
}
/* 与水质监测 .wqs-meta 同款卡片：无边框/阴影、同渐变与圆角 */
.twm-meta {
  flex: none;
  box-sizing: border-box;
  padding: 10px 12px 12px;
  border-radius: 4px;
  background: linear-gradient(91.86deg, rgba(254, 254, 255, 0.88) -10.11%, rgba(220, 238, 255, 0.78) 107.13%);
}
.twm-site {
  position: relative;
  flex: none;
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 10px;
}
.twm-select-btn {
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
.twm-select-btn b { font-weight: 700; }
.twm-site-name {
  font-size: 18px;
  color: #164387;
}
.twm-caret {
  width: 0;
  height: 0;
  border-left: 6px solid transparent;
  border-right: 6px solid transparent;
  border-top: 8px solid #2371f7;
}
.twm-updated {
  margin-left: auto;
  font-size: 16px;
  color: #4b83b4;
  white-space: nowrap;
}
.twm-select {
  position: absolute;
  z-index: 40;
  top: calc(100% + 4px);
  left: 0;
  right: 0;
  max-height: 268px;
  overflow: auto;
  padding: 4px;
  border: 1px solid #2e86d8;
  border-radius: 6px;
  background: #fff;
  box-shadow: 0 6px 18px #0a4f8a33;
}
.twm-group + .twm-group {
  margin-top: 3px;
  padding-top: 3px;
  border-top: 1px dashed #8fc7e8;
}
.twm-group > em {
  display: block;
  padding: 1px 4px;
  font-style: normal;
  font-size: 16px;
  line-height: 22px;
  color: #4b83b4;
}
.twm-opt {
  display: block;
  width: 100%;
  border: 0;
  border-radius: 4px;
  background: transparent;
  padding: 3px 6px;
  font-family: inherit;
  font-size: 16px;
  line-height: 22px;
  color: #164387;
  text-align: left;
  cursor: pointer;
}
.twm-opt:hover,
.twm-opt.on { background: #d8eeff; }
.twm-hd {
  flex: none;
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 10px 0 6px;
}
.twm-bar {
  flex: none;
  width: 5px;
  height: 20px;
  border-radius: 2px;
  background: #2371f7;
}
.twm-hd > span {
  font-size: 18px;
  font-weight: 700;
  color: #164387;
}
.twm-views {
  display: flex;
  margin-left: auto;
}
.twm-views button {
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
.twm-views button:first-child { border-radius: 4px 0 0 4px; }
.twm-views button:last-child { border-radius: 0 4px 4px 0; margin-left: -1px; }
.twm-views button.on {
  border-color: #EAF6FF;
  background: linear-gradient(180deg, #7AB7FF 0%, #2B76E8 100%);
  color: #fff;
}
.twm-views button.on::after {
  content: '';
  position: absolute;
  left: 0;
  right: 0;
  bottom: -1px;
  height: 3px;
  border-radius: 1px;
  background: #ffcf3f;
}
.twm-body {
  flex: 1 1 auto;
  min-height: 0;
  overflow: hidden;
}
.twm-body.is-table { overflow: hidden; }
/* 抽屉内容随纵向滚动，给图表和表格保留可计算的高度。 */
.twm-fixed { height: auto; }
.twm-fixed .twm-site { flex-wrap: wrap; }
.twm-fixed .twm-body { flex: none; height: 220px; }
.twm-fixed :deep(.farm-metric-value i) { display: block; margin-left: 0; }
.twm-fixed :deep(.farm-metric-value b) { line-height: 22px; }
.twm-state {
  box-sizing: border-box;
  height: 100%;
  display: grid;
  place-items: center;
  font-size: 16px;
  color: #4b83b4;
  border: 1px dashed #8fc7e8aa;
  border-radius: 6px;
}
/* 数据表样式与水质监测 .wqs-table 同款：蓝框 + 无底色表头 + 渐变浅蓝数据区 + 深蓝字 */
.twm-table {
  box-sizing: border-box;
  height: 100%;
  display: flex;
  flex-direction: column;
  border: 1px solid #8dceff;
  border-radius: 4px;
  overflow: hidden;
}
.twm-tbody {
  flex: 1;
  min-height: 0;
  overflow: auto;
  background: linear-gradient(91.86deg, rgba(254, 254, 255, 0.88) -10.11%, rgba(220, 238, 255, 0.78) 107.13%);
  scrollbar-width: thin;
  scrollbar-color: #8fc7e855 transparent;
}
.twm-tbody::-webkit-scrollbar { width: 4px; }
.twm-tbody::-webkit-scrollbar-thumb { background: #8fc7e855; border-radius: 2px; }
.twm-tr {
  display: grid;
  grid-template-columns: 1.4fr repeat(5, 1fr);
  align-items: center;
  min-height: 28px;
  padding: 10px;
  font-size: 16px;
  line-height: 22px;
  color: #164387;
}
.twm-tbody .twm-tr { border-bottom: 1px solid #eaf6ff; }
.twm-tbody .twm-tr:last-child { border-bottom: 0; }
.twm-tr span {
  min-width: 0;
  text-align: center;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.twm-tr span:first-child { text-align: left; }
.twm-tr span.on { color: #2371f7; font-weight: 700; }
.twm-th {
  flex: none;
  border-bottom: 1px solid #8fc7e888;
  font-weight: 700;
}
.twm-pager {
  flex: none;
  display: flex;
  align-items: center;
  gap: 5px;
  height: 27px;
  padding: 0 6px;
  border-top: 1px solid #8fc7e888;
  background: #eaf6ffb3;
}
.twm-pager em {
  font-style: normal;
  font-size: 16px;
  color: #4b83b4;
  white-space: nowrap;
}
body.dark .twm-select,
body.dark .twm-state { background: #0b2e57; border-color: #7fdbff; }
body.dark .twm-opt { color: #d7ecff; }
body.dark .twm-opt:hover,
body.dark .twm-opt.on { background: #12508b; }
body.dark .twm-select-btn,
body.dark .twm-site-name,
body.dark .twm-hd > span,
body.dark .twm-tr { color: #d8ecff; }
body.dark .twm-updated,
body.dark .twm-group > em,
body.dark .twm-pager em { color: #8fbee4; }
body.dark .twm-table { border-color: #1B5A93; }
body.dark .twm-th {
  background: linear-gradient(90deg, #0D3A6B, #123F6E);
  border-bottom-color: #2F7FC2;
}
body.dark .twm-views button { background: #0a2a52cc; border-color: #1b5a93; color: #bfe7ff; }
body.dark .twm-views button.on { background: linear-gradient(#2e86d8, #0a4f8a); color: #fff; }
body.dark .twm-pager { background: #0a2a52cc; }
</style>
