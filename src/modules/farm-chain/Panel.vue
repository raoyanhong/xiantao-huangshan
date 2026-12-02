<template>
  <Teleport to="#stage" defer>
    <div class="cp-farm-left-col">
      <PanelShell
        id="chain-panel-left"
        class="cp-farm-left"
        title="健康养殖"
        body-class="cp-body cp-farmbody cp-farmleft"
      >
        <template v-if="data">
          <FarmKpiGrid
            :items="data.kpis"
            @member-list="emit('member-list-open')"
          />
          <TownAreaRank />
        </template>
        <div v-else-if="error" class="cp-note">{{ error }}</div>
      </PanelShell>

      <PanelShell
        class="cp-farm-weather"
        title="气象服务"
        body-class="cp-body cp-farmbody cp-farmweather"
      >
        <template #header-extra>
          <button type="button" class="farm-header-badge" @click="forecastOpen = true">
            近7日预报
          </button>
        </template>
        <WeatherTab v-if="data" :weather="data.weather" />
        <div v-else-if="error" class="cp-note">{{ error }}</div>
      </PanelShell>
    </div>

    <!-- 地图左下角图例：竖排两项，点击切换对应监测点图层显隐 -->
    <div class="farm-map-legend">
      <button
        v-for="item in LEGEND_LAYERS"
        :key="item.key"
        type="button"
        class="farm-map-legend-item"
        :class="{ off: hiddenLayers.includes(item.key) }"
        :title="`${hiddenLayers.includes(item.key) ? '显示' : '隐藏'}${item.label}`"
        @click="onLegendToggle(item.key, item.label)"
      >
        <img :src="item.icon" alt="" /><span>{{ item.label }}</span>
      </button>
    </div>

    <WeatherForecastDialog
      :open="forecastOpen"
      :weather="data?.weather"
      @close="forecastOpen = false"
    />

    <Teleport to="#stage">
      <MemberListPanel
        v-if="memberListOpen && !drawerFarmer"
        :active-id="memberActiveId"
        @close="emit('member-list-close')"
        @select="farmer => emit('member-select', farmer)"
      />
      <FarmDetailDrawer
        v-else-if="drawerFarmer"
        overlay
        :farmer="drawerFarmer"
        @close="emit('farmer-close')"
        @show-ponds="emit('show-ponds')"
      />
    </Teleport>
  </Teleport>

  <PanelShell
    class="cp-farm-water"
    title="水质监测"
    body-class="cp-body cp-farmbody cp-farmwater"
  >
    <template #header-extra>
      <FarmHeaderActions
        :count="`${stationCount}个监测站`"
        title="水质监测"
        more
        @more="waterStationRef?.openAll()"
      />
    </template>
    <template v-if="data">
      <p v-if="waterQualityError" class="cp-note">{{ waterQualityError }}</p>
      <WaterQualityStation
        ref="waterStationRef"
        :data="data.waterQuality"
        @locate="emit('water-quality-locate', $event)"
        @notify="emit('notify', $event)"
      />
    </template>
    <div v-else-if="error" class="cp-note">{{ error }}</div>
  </PanelShell>

  <PanelShell
    class="cp-farm-tail"
    title="尾水监测"
    body-class="cp-body cp-farmbody cp-farmtail"
  >
    <template #header-extra>
      <FarmHeaderActions :count="tailStationText" title="尾水监测" />
    </template>
    <TailWaterTab />
  </PanelShell>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { storeToRefs } from 'pinia'
import PanelShell from '@/components/panel/PanelShell.vue'
import { useChainStore } from '@/stores/chain'
import { useFarmChain } from './useFarmChain'
import { useTailDevices } from './useTailDevices'
import FarmKpiGrid from './components/FarmKpiGrid.vue'
import TownAreaRank from './components/TownAreaRank.vue'
import WaterQualityStation from './components/WaterQualityStation.vue'
import TailWaterTab from './components/TailWaterTab.vue'
import WeatherTab from './components/WeatherTab.vue'
import WeatherForecastDialog from './components/WeatherForecastDialog.vue'
import FarmHeaderActions from './components/FarmHeaderActions.vue'
import FarmDetailDrawer from './components/FarmDetailDrawer.vue'
import MemberListPanel from './components/MemberListPanel.vue'
import { PIN_WQ_GREEN, PIN_TW_GREEN, PIN_FARMER_SQUARE } from '@/components/map/designMarkers'
import pondIcon from '@/assets/image/farm/pond-legend.png'
import type { FarmerRecord } from './types'

defineProps<{
  /** 地图点击养殖户后打开的档案，浮在右侧面板之上展示 */
  drawerFarmer?: FarmerRecord | null
  /** 左侧「养殖会员」统计点击后展示的会员列表 */
  memberListOpen?: boolean
  /** 从详情返回列表时保持选中行 */
  memberActiveId?: string
}>()

const emit = defineEmits<{
  notify: [message: string]
  'farmer-close': []
  'show-ponds': []
  'water-quality-locate': [payload: { lon: number; lat: number; zoom: number; label: string }]
  'member-list-open': []
  'member-list-close': []
  'member-select': [farmer: FarmerRecord]
}>()

const { data, error, waterQualityError } = useFarmChain()
const { devices: tailDevices } = useTailDevices()
/** 尾水站数随平台设备列表变化，不再写死 */
const tailStationText = computed(() =>
  tailDevices.value.length ? `${tailDevices.value.length}个村站` : '',
)
const chain = useChainStore()
const { hiddenLayers } = storeToRefs(chain)
const waterStationRef = ref<InstanceType<typeof WaterQualityStation> | null>(null)
/** 「近7日预报」弹框 */
const forecastOpen = ref(false)

/**
 * 图例项与图层管理同源：key 对应 map-layers/config 的图层 key。
 */
const LEGEND_LAYERS = [
  { key: 'subject', label: '养殖户', icon: PIN_FARMER_SQUARE },
  { key: 'pond', label: '塘口', icon: pondIcon },
  { key: 'waterQuality', label: '水质监测', icon: PIN_WQ_GREEN },
  { key: 'tailwater', label: '尾水监测', icon: PIN_TW_GREEN },
] as const

const stationCount = computed(() => data.value?.waterQuality.devices.length ?? 0)

/** 图例点击：与图层面板共用 hiddenLayers，切换对应图层显隐 */
function onLegendToggle(key: string, label: string) {
  const on = hiddenLayers.value.includes(key)
  chain.setLayer(key, on)
  emit('notify', `${on ? '已显示：' : '已隐藏：'}${label}`)
}
</script>

<style scoped>
.cp-farm-left-col {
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
/* 左栏按 7:3 分配：健康养殖 7 份、气象服务 3 份（gap 由容器单独扣除） */
.cp-farm-left-col > .card.panel-shell:first-child {
  flex: 7 1 0;
  min-height: 0;
}
.cp-farm-left-col > .card.panel-shell:last-child {
  flex: 3 1 0;
  min-height: 0;
}
.cp-farm-water,
.cp-farm-tail {
  flex: 1 1 auto;
  min-height: 0;
}
.cp-farm-water {
  flex-grow: 1.15;
}
.farm-header-badge {
  display: inline-block;
  border: 1px solid #8fc7e8;
  border-radius: 3px;
  background: #ffffffcc;
  padding: 1px 10px;
  font-family: inherit;
  font-size: 16px;
  line-height: 24px;
  color: #164387;
  cursor: pointer;
}
button.farm-header-badge {
  font-family: inherit;
  cursor: pointer;
}
button.farm-header-badge:hover {
  background: #d8eeff;
}
/* 地图图例：竖排；贴左面板右缘，抬高到底部导航栏之上 */
.farm-map-legend {
  position: absolute;
  left: 440px;
  bottom: 120px;
  z-index: 12;
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: 8px;
  padding: 10px;
  box-shadow: 0px 4px 20px 0px #8DCEFF80 inset;
  border: 1px solid #E2F2FFB2;
  background: #E2F2FFB2;
  border-radius: 4px;
  color: #164387;
  font-size: 16px;
  line-height: 24px;
}
.farm-map-legend-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 0;
  border: 0;
  background: none;
  color: inherit;
  font: inherit;
  white-space: nowrap;
  cursor: pointer;
}
.farm-map-legend-item img {
  width: 30px;
  height: 30px;
  object-fit: contain;
}
.farm-map-legend-item.off {
  opacity: 0.45;
}
.farm-map-legend-item:hover:not(.off) {
  color: #2371f7;
}
.farm-map-legend-item:focus-visible {
  outline: 1px solid #2371f7;
  outline-offset: 2px;
}
</style>

<!-- 面板 body 属于 PanelShell 子组件，scoped 穿不透；用全局样式精确锁定健康养殖专题 -->
<style>
#chain-panel.cp-panel-host {
  display: flex;
  flex-direction: column;
  gap: 8px;
  overflow: visible;
}
/* 左栏容器已负责定位；原 #chain-panel-left 全局绝对定位需在此复位，保证两卡片顺序堆叠 */
#chain-panel-left.cp-farm-left {
  position: relative;
  left: auto;
  right: auto;
  top: auto;
  bottom: auto;
  width: 100%;
  height: auto;
}
#drawer.cp-drawer-overlay {
  left: auto;
  right: 24px;
  top: 120px;
  bottom: 24px;
  width: 400px;
  z-index: 22;
}
#chain-panel .panel-body.cp-body.cp-farmwater,
#chain-panel .panel-body.cp-body.cp-farmtail,
.cp-farm-left-col .panel-body.cp-body.cp-farmleft,
.cp-farm-left-col .panel-body.cp-body.cp-farmweather {
  display: flex;
  flex-direction: column;
  overflow: hidden;
  padding: 10px 10px 14px;
}
.cp-farm-left-col .panel-body.cp-body.cp-farmleft {
  padding: 12px 22px 14px;
}
.cp-farm-left-col .panel-header h2,
#chain-panel .panel-header h2 {
  font-size: 22px;
  line-height: 52px;
}
/* 右侧「站数」落在标题栏浅蓝斜切带内，「更多>」贴右边缘 */
#chain-panel .cp-farm-water .panel-header__extra,
#chain-panel .cp-farm-tail .panel-header__extra {
  left: 44%;
  right: 12px;
  justify-content: stretch;
}
/* 健康养殖面板拿到 6 份高度后，TOP5 区域吸收剩余空间，避免底部大块留白 */
.cp-farm-left-col .panel-body.cp-farmleft .farm-rank {
  flex: 1 1 auto;
  min-height: 0;
  margin-top: 12px;
  display: flex;
  flex-direction: column;
}
.cp-farm-left-col .panel-body.cp-farmleft .farm-rank-list {
  flex: 1 1 auto;
  min-height: 0;
  display: flex;
  flex-direction: column;
  justify-content: space-evenly;
}
.cp-farm-left-col .panel-body.cp-farmleft .farm-rank-row + .farm-rank-row {
  margin-top: 0;
}
/* 气象卡吸收面板剩余高度，六项指标均匀撑满 */
.cp-farm-left-col .panel-body.cp-farmweather .cp-wx {
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  height: 100%;
  border: 0;
  background: transparent;
  padding: 0;
}
.cp-farm-left-col .panel-body.cp-farmweather .cp-wx-ico img,
.cp-farm-left-col .panel-body.cp-farmweather .cp-wx-ico svg {
  width: 56px;
  height: 56px;
  object-fit: contain;
}
.cp-farm-left-col .panel-body.cp-farmweather .cp-wx-grid {
  flex: 1 1 auto;
  grid-template-rows: repeat(2, minmax(0, 1fr));
  gap: 9px;
  margin-top: 16px;
}
.cp-farm-left-col .panel-body.cp-farmweather .cp-wx-grid > div {
  box-sizing: border-box;
  padding: 5px;
  border: none;
  border-radius: 4px;
  background: linear-gradient(180deg, #ffffffeb, #eaf6ffd9);
  box-shadow: none !important;
  display: flex !important;
  flex-direction: column !important;
  justify-content: center !important;
  gap: 5px !important;
}
/* KPI：标签在上、数值在下，半透明白底切图卡（对齐设计稿） */
.cp-farm-left-col .cp-kpis.cp-kpis-icon { gap: 10px; }
.cp-farm-left-col .cp-kpi {
  height: 88px;
  padding: 0 12px;
  gap: 7px;
  border: none;
  border-radius: 4px;
  background: linear-gradient(91.86deg, rgba(254, 254, 255, 0.88) -10.11%, rgba(220, 238, 255, 0.78) 107.13%);
  box-shadow: 0 2px 6px #2b7cc414, inset 0 -2px 0 #bfe6ffcc;
}
/* 设计稿无图层状态圆点 */
.cp-farm-left-col .cp-kpi.cp-kpi-act::after { display: none; }
.cp-farm-left-col .cp-kpi-ico {
  width: 50px;
  height: 50px;
  padding: 0;
  border: 0;
  background: transparent;
}
.cp-farm-left-col .cp-kpi-main { gap: 3px; }
.cp-farm-left-col .cp-kpi-main span {
  font-size: 18px;
  font-weight: 700;
  color: #164387;
}
.cp-farm-left-col .cp-kpi-main b { color: #2371f7; }
/* 气象指标逐格着色（设计稿：#174387 / #2471F7 / #11CA15 / #FF7B02 / #FF4F52 / #A535FA） */
.cp-farm-left-col .cp-wx-tone-blue b { color: #2471f7; }
.cp-farm-left-col .cp-wx-tone-green b { color: #11ca15; }
.cp-farm-left-col .cp-wx-tone-orange b { color: #ff7b02; }
.cp-farm-left-col .cp-wx-tone-red b { color: #ff4f52; }
.cp-farm-left-col .cp-wx-tone-purple b { color: #a535fa; }
/* 气象服务：标题与右上角标签 */
.cp-farm-left-col .panel-header h2 {
  color: #174387;
  text-shadow: 0 1px 0 #ffffff;
  -webkit-text-stroke: 0.5px #ffffff;
  paint-order: stroke fill;
}
.farm-header-badge {
  border-color: #bedcf4;
  background: #ffffffeb;
  color: #305995;
}
/* 气象服务：实况文字（描述与日期统一主色，日期用窄体避免与描述重叠） */
.cp-farm-left-col .cp-wx-temp small,
.cp-farm-left-col .cp-wx-temp span,
.cp-farm-left-col .cp-wx-meta span,
.cp-farm-left-col .cp-wx-meta em {
  color: #174387;
}

.cp-farm-left-col .cp-wx-meta em {
  font-family: Bebas, "Microsoft YaHei", sans-serif;
  letter-spacing: 0.3px;
}
/* 气象服务：指标卡（浅蓝底、白色细边、数值单位同字号且同主色） */
.cp-farm-left-col .panel-body.cp-body.cp-farmweather .cp-wx-grid > div {
  padding: 7px 9px;
  border-color: #ffffffcc;
  background: linear-gradient(180deg, #edf5fc, #e4f0fb);
  box-shadow: 0 1px 4px #4d90c414, inset 0 -2px 0 #bbddf0;
}
.cp-farm-left-col .cp-wx-grid span {
  color: #174387;
}
.cp-farm-left-col .cp-wx-grid i {
  font-weight: 700;
  color: #174387;
}
.cp-farm-left-col .cp-wx-grid i.cp-wx-degree {
  margin-left: 0;
  font-size: 12px !important;
  vertical-align: super;
  color: #a535fa;
}
.cp-farm-left-col .cp-wx-grid i.cp-wx-suffix {
  margin-left: 4px;
  color: #174387;
}
#chain-panel .wqs-updated,
#chain-panel .twm-updated {
  font-size: 14px !important;
}

/* 字号白名单：健康养殖专题仅使用 16 / 18 / 22px */
.cp-farm-left-col .farm-rank-tag,
.cp-farm-left-col .farm-rank-name,
.cp-farm-left-col .farm-rank-value small,
.cp-farm-left-col .cp-wx-meta span,
.cp-farm-left-col .cp-wx-meta em,
.cp-farm-left-col .cp-wx-grid span,
.cp-farm-left-col .cp-wx-grid i,
.farm-header-badge,
#chain-panel .farm-header-count,
#chain-panel .farm-header-more,
#chain-panel .wqs-select i,
#chain-panel .wqs-options button,
#chain-panel .wqs-views button,
#chain-panel .wqs-state,
#chain-panel .wqs-tr,
#chain-panel .farm-metric-label,
#chain-panel .farm-metric-value i,
#chain-panel .farm-trend-legend button,
#chain-panel .twm-select-btn i,
#chain-panel .twm-opt,
#chain-panel .twm-group > em,
#chain-panel .twm-views button,
#chain-panel .twm-state,
#chain-panel .twm-tr,
#chain-panel .twm-pager em,
#chain-panel .twm-pager button,
.cp-farm-left-col .cp-note,
#chain-panel .cp-note {
  font-size: 16px !important;
}
.cp-farm-left-col .cp-wx-temp b{
  font-size: 36px !important;
  color: #2471f7;
}
.cp-farm-left-col .cp-kpi b,
.cp-farm-left-col .cp-wx-grid b,
#chain-panel .farm-metric-value b {
  font-size: 22px !important;
}
/* KPI 文字：标签/单位 18px 深蓝加粗，数值 22px 亮蓝，按截图口径 */
.cp-farm-left-col .cp-kpis.cp-kpis-icon .cp-kpi-main span {
  font: 700 18px/24px "Microsoft YaHei", "PingFang SC", sans-serif !important;
  color: #164387;
}
.cp-farm-left-col .cp-kpis.cp-kpis-icon .cp-kpi b {
  font-size: 22px !important;
  line-height: 26px;
  color: #2371f7;
}
.cp-farm-left-col .cp-kpis.cp-kpis-icon .cp-kpi b small {
  font: 700 18px/24px "Microsoft YaHei", "PingFang SC", sans-serif !important;
  margin-left: 4px;
  color: #164387;
}
body.dark .cp-farm-left-col .cp-kpis.cp-kpis-icon .cp-kpi-main span,
body.dark .cp-farm-left-col .cp-kpis.cp-kpis-icon .cp-kpi b small {
  color: #8fbee4;
}
body.dark .cp-farm-left-col .cp-kpis.cp-kpis-icon .cp-kpi b {
  color: #d8ecff;
}
.cp-farm-left-col .farm-rank-value,
#chain-panel .wqs-select b,
#chain-panel .wqs-hd > span,
#chain-panel .twm-select-btn b,
#chain-panel .twm-hd > span {
  font-size: 18px !important;
}
body.dark .farm-map-legend {
  border-color: #1b5a93;
  background: #0a2a52dd;
  color: #d8ecff;
  box-shadow: none;
}
body.dark .farm-header-badge {
  background: #0a2a52cc;
  border-color: #1b5a93;
  color: #bfe7ff;
}
/* 深色主题：保留气象卡与文字的深色可读性 */
body.dark .cp-farm-left-col .panel-header h2 {
  color: #c8edff;
  text-shadow: none;
}
body.dark .cp-farm-left-col .panel-body.cp-body.cp-farmweather .cp-wx-grid > div {
  border-color: #1b5a93;
  background: #0d3a6b;
  box-shadow: none;
}
body.dark .cp-farm-left-col .cp-wx-temp small,
body.dark .cp-farm-left-col .cp-wx-temp span,
body.dark .cp-farm-left-col .cp-wx-meta span,
body.dark .cp-farm-left-col .cp-wx-meta em,
body.dark .cp-farm-left-col .cp-wx-grid span,
body.dark .cp-farm-left-col .cp-wx-grid i {
  color: #bfe7ff;
}
</style>
