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
      <MetricStrip v-if="tailMetrics.length" :metrics="tailMetrics" />
    </div>

    <div class="twm-hd">
      <i class="twm-bar" aria-hidden="true" />
      <span>监测数据</span>
      <div class="twm-views" role="group" aria-label="监测数据展示方式">
        <button type="button" :class="{ on: view === 'chart' }" :aria-pressed="view === 'chart'" @click="view = 'chart'">数据图</button>
        <button type="button" :class="{ on: view === 'table' }" :aria-pressed="view === 'table'" @click="view = 'table'">数据表</button>
      </div>
    </div>

    <div class="twm-body">
      <div v-if="historyLoading" class="twm-state">历史数据加载中…</div>
      <div v-else-if="historyError && !historyRows.length" class="twm-state">数据获取失败</div>
      <div v-else-if="!historyRows.length" class="twm-state">该时段暂无历史数据</div>
      <div v-else-if="!visibleMetrics.length" class="twm-state">该时段暂无监测指标</div>
      <FarmTrendChart
        v-else-if="view === 'chart'"
        :points="trendPoints"
        :legend="legend"
        :active-key="activeMetric ?? ''"
        :standard="activeStandard"
        @select="key => selectedMetric = key as TailMetricKey"
      />
      <div v-else class="twm-table" :style="{ '--twm-metric-cols': visibleMetrics.length }">
        <div class="twm-tr twm-th">
          <span>时间</span>
          <span v-for="metric in visibleMetrics" :key="metric.key">{{ DISPLAY[metric.key].label }}</span>
        </div>
        <div class="twm-tbody">
          <div v-for="row in pageRows" :key="row.time" class="twm-tr">
            <span>{{ formatAxisTime(row.time) }}</span>
            <span v-for="metric in visibleMetrics" :key="metric.key" :class="{ on: metric.key === activeMetric }">
              {{ formatMetric(row.values[metric.key], metric) }}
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
  fetchDeviceHistory,
  fetchDeviceLatest,
  type TailDevice,
  type TailHistoryResult,
  type TailLatestReading,
  type TailMetricKey,
  type TailMetricMeta,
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

/** 下拉中隐藏的站点：仅影响站点选择，地图点位、养殖户详情和站点计数不变 */
const HIDDEN_SITE_NAMES = new Set(['张沟镇先锋村朱传宝'])

const { devices, loading: devicesLoading, error: devicesError, ensureLoaded } = useTailDevices()

/** 可选站点：过滤隐藏站点后，「张沟镇」分组自然消失 */
const selectableDevices = computed(() =>
  devices.value.filter(device => !HIDDEN_SITE_NAMES.has(device.name.trim())),
)

const currentId = ref<number | null>(null)
const currentDevice = computed(
  () => devices.value.find(device => device.id === currentId.value) ?? selectableDevices.value[0] ?? null,
)
const deviceTip = computed(() => {
  if (devicesLoading.value) return '设备加载中…'
  return devicesError.value ? '设备加载失败' : '暂无设备'
})

const latest = ref<TailLatestReading | null>(null)

const siteRef = ref<HTMLElement | null>(null)
const selectorOpen = ref(false)
const view = ref<'chart' | 'table'>('chart')
const selectedMetric = ref<TailMetricKey>('dissolvedOxygen')
const activeMetric = computed(() => visibleKeys.value.has(selectedMetric.value)
  ? selectedMetric.value
  : visibleMetrics.value[0]?.key)
/** 当前指标的排放标准上下限：口径来自 TAIL_METRICS，传给折线图画标准虚线 */
const activeStandard = computed(() => {
  const meta = TAIL_METRICS.find(item => item.key === activeMetric.value)
  return meta ? { min: meta.standardMin, max: meta.standardMax, unit: meta.unit } : undefined
})
const history = ref<TailHistoryResult | null>(null)
const historyRows = computed(() => history.value?.rows ?? [])
const historyLoading = ref(false)
const historyError = ref('')

const PAGE_SIZE = 20
const page = ref(1)
const tableRows = computed(() => [...historyRows.value].reverse())
const pageCount = computed(() => Math.max(1, Math.ceil(tableRows.value.length / PAGE_SIZE)))
const pageRows = computed(() =>
  tableRows.value.slice((page.value - 1) * PAGE_SIZE, page.value * PAGE_SIZE),
)

// 最新数据和整段历史共同识别本站通道，个别采样缺测时不会隐藏指标。
const visibleKeys = computed(() => new Set([
  ...(latest.value?.metricKeys ?? []),
  ...(history.value?.metricKeys ?? []),
]))
const visibleMetrics = computed(() => TAIL_METRICS.filter(meta => visibleKeys.value.has(meta.key)))
const legend = computed(() => TAIL_LEGEND.filter(item => visibleMetrics.value.some(meta => meta.key === item.key)))

const tailMetrics = computed<FarmMetricItem[]>(() => visibleMetrics.value.map(meta => ({
  label: DISPLAY[meta.key].label,
  value: formatMetric(latest.value?.values[meta.key], meta),
  unit: DISPLAY[meta.key].unit,
  tone: DISPLAY[meta.key].tone,
})))

const trendPoints = computed<FarmTrendPoint[]>(() => historyRows.value.map(row => ({
  time: formatAxisTime(row.time),
  value: activeMetric.value ? row.values[activeMetric.value] : null,
})))

const townGroups = computed(() => {
  const groups: Array<{ town: string; devices: TailDevice[] }> = []
  for (const device of selectableDevices.value) {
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

function formatMetric(value: number | null | undefined, metric: TailMetricMeta): string {
  return value == null ? '—' : value.toFixed(metric.digits)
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
    history.value = result
    page.value = 1
  } catch (error) {
    if (seq !== historySeq) return
    history.value = null
    historyError.value = error instanceof Error ? error.message : '历史数据加载失败'
  } finally {
    if (seq === historySeq) historyLoading.value = false
  }
}

async function toggleSelector(): Promise<void> {
  if (!selectableDevices.value.length) {
    await ensureLoaded()
    selectorOpen.value = selectableDevices.value.length > 0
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
  history.value = null
  view.value = 'chart'
  const end = new Date()
  const start = new Date(end.getTime() - 24 * 60 * 60 * 1000)
  void loadLatest(device.id)
  void loadHistory(device.id, start, end)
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
    devices.value.find(item => item.id === preferredId) ?? selectableDevices.value[0] ?? null
  if (!target) return
  selectDevice(target)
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

<style scoped src="./tail-water-tab.css"></style>
