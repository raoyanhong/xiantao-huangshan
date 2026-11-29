<template>
  <div class="cp-wq">
    <div class="cp-wq-hd">
      <span>在线监测</span>
      <b>{{ data.devices.length }} 台设备</b>
      <button class="cp-wq-btn" type="button" @click="dialogOpen = true">查看全部</button>
    </div>
    <div class="cp-wq-sec">
      <div ref="listRef" class="cp-pondlist">
        <div class="cp-pondtrack">
          <div
            v-for="(device, index) in doubled"
            :key="index"
            class="cp-pondrow cp-pondrow-click"
            :title="`${rowTitle(device)}｜点击定位到地图`"
            @click="locateDevice(device)"
          >
            <div class="r1">
              <span class="no">{{ String((index % devices.length) + 1).padStart(2, '0') }}</span>
              <span class="nm">{{ device.id }}</span>
              <span class="rate" :class="statusClass(device)">{{ statusText(device) }}</span>
            </div>
            <div class="r2">
              <span class="m"><i>pH</i><b>{{ metric(device.ph, 2) }}</b></span>
              <span class="m"><i>溶氧</i><b>{{ metric(device.dissolvedOxygen, 1) }}</b></span>
              <span class="m"><i>水温</i><b>{{ metric(device.waterTemperature, 1) }}</b></span>
              <span class="m"><i>氨氮</i><b>{{ metric(device.ammoniaNitrogen, 2) }}</b></span>
              <span class="tm">{{ device.sampledAt || '无上报' }}</span>
            </div>
          </div>
        </div>
      </div>

      <div class="cp-wq-foot">
        <span>参考阈值 {{ thresholdText }}</span>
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
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { startVerticalStepScroll } from '@/composables/useVerticalStepScroll'
import { WATER_METRICS, type WaterQualityData, type WaterQualityDevice } from '../types'
import WaterQualityDialog from './WaterQualityDialog.vue'
import WaterQualityDetailDialog from './WaterQualityDetailDialog.vue'
import { waterQualitySelection } from '../waterQualitySelection'

const props = defineProps<{
  data: WaterQualityData
}>()

const emit = defineEmits<{
  locate: [payload: { lon: number; lat: number; zoom: number; label: string }]
  notify: [message: string]
}>()

const listRef = ref<HTMLElement | null>(null)
const dialogOpen = ref(false)
const detailOpen = ref(false)
const detailDevice = ref<WaterQualityDevice | null>(null)
let stopScroll: (() => void) | undefined

const devices = computed(() => props.data.devices)
const doubled = computed(() => [...devices.value, ...devices.value])

/** 与 pointColor / 图表虚线同源，避免列表底部展示旧阈值 */
const thresholdText = computed(() => WATER_METRICS.map(metric => {
  const unit = metric.unit ? ` ${metric.unit}` : ''
  if (metric.min !== undefined && metric.max !== undefined) return `${metric.label} ${metric.min}~${metric.max}${unit}`
  if (metric.min !== undefined) return `${metric.label}≥${metric.min}${unit}`
  if (metric.max !== undefined) return `${metric.label}≤${metric.max}${unit}`
  return metric.label
}).join(' · '))

/** 列表行只负责飞行定位；详情弹框由地图「尾」字点位点击触发 */
function locateDevice(device: WaterQualityDevice) {
  if (device.longitude === null || device.latitude === null) {
    emit('notify', `${device.id} 无有效坐标，无法定位`)
    return
  }
  emit('locate', {
    lon: device.longitude,
    lat: device.latitude,
    zoom: 6000,
    label: `水质监测点 ${device.id}`,
  })
}

function openDetail(device: WaterQualityDevice) {
  detailDevice.value = device
  detailOpen.value = true
}

/** 地图「尾」字点位点击后复用同一个详情弹框 */
watch(waterQualitySelection, device => {
  if (!device) return
  openDetail(device)
  waterQualitySelection.value = null
})

function metric(value: number | null, digits: number) {
  return value == null ? '—' : value.toFixed(digits)
}

function statusText(device: WaterQualityDevice) {
  if (!device.hasData) return '无数据'
  return device.sameSampleTime ? '同批次' : '非同批次'
}

function statusClass(device: WaterQualityDevice) {
  if (!device.hasData) return 'none'
  return device.sameSampleTime ? 'good' : 'mid'
}

function rowTitle(device: WaterQualityDevice) {
  return `${device.id}｜pH ${metric(device.ph, 2)}｜溶氧 ${metric(device.dissolvedOxygen, 1)}｜水温 ${metric(device.waterTemperature, 1)}｜氨氮 ${metric(device.ammoniaNitrogen, 2)}｜最新上报 ${device.sampledAt || '—'}｜${statusText(device)}`
}

onMounted(async () => {
  await nextTick()
  if (listRef.value) stopScroll = startVerticalStepScroll(listRef.value, 3200, 2200)
})

onBeforeUnmount(() => stopScroll?.())
</script>

<style scoped>
/* 「在线监测 / 设备数 / 查看全部」同排，按钮靠右 */
.cp-wq-hd .cp-wq-btn {
  margin-left: auto;
}
.cp-pondlist {
  position: relative;
  overflow: hidden;
  height: 282px;
  border: 1px solid var(--line);
  background: color-mix(in srgb, var(--edge) 88%, transparent);
}
.cp-pondtrack {
  display: flex;
  flex-direction: column;
  will-change: transform;
}
.cp-pondrow {
  box-sizing: border-box;
  height: 47px;
  min-height: 47px;
  padding: 4px 7px;
  border-bottom: 1px dashed color-mix(in srgb, var(--line) 45%, transparent);
}
.cp-pondrow:hover {
  background: color-mix(in srgb, var(--accent) 10%, transparent);
}
.cp-pondrow-click {
  cursor: pointer;
}
.cp-pondrow .r1 {
  display: flex;
  align-items: center;
  gap: 6px;
  line-height: 19px;
}
.cp-pondrow .no {
  flex: none;
  width: 18px;
  font-family: Bebas, "Microsoft YaHei", sans-serif;
  font-size: 12.5px;
  color: var(--sub);
  text-align: center;
}
.cp-pondrow .nm {
  flex: 1;
  min-width: 0;
  font-family: Bebas, "Microsoft YaHei", sans-serif;
  font-size: 14.5px;
  letter-spacing: 0.6px;
  color: var(--brand);
}
.cp-pondrow .rate {
  flex: none;
  font-family: Bebas, "Microsoft YaHei", sans-serif;
  font-size: 11px;
  font-weight: 400;
  line-height: 16px;
}
.cp-pondrow .rate.good {
  color: var(--green);
}
.cp-pondrow .rate.mid {
  color: var(--orange);
}
.cp-pondrow .rate.bad {
  color: var(--red);
}
.cp-pondrow .rate.none {
  color: var(--gray);
}
.cp-pondrow .r2 {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr)) auto;
  align-items: baseline;
  gap: 4px;
}
.cp-pondrow .m {
  display: flex;
  align-items: baseline;
  justify-content: center;
  gap: 2px;
  min-width: 0;
}
.cp-pondrow .m i {
  font-style: normal;
  font-size: 10px;
  color: var(--sub);
  white-space: nowrap;
}
.cp-pondrow .m b {
  font-family: Bebas, "Microsoft YaHei", sans-serif;
  font-size: 13.5px;
  line-height: 15px;
  font-weight: 400;
  color: var(--accent);
}
.cp-pondrow .tm {
  flex: none;
  font-size: 10.5px;
  color: var(--gray);
  white-space: nowrap;
}
</style>
