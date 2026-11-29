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
            :active-keys="activeKeys"
            :toggleable="TOGGLE_LAYERS"
            @toggle-layer="onToggleLayer"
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
        <template #header-extra><span class="farm-header-badge">近7日预报</span></template>
        <WeatherTab v-if="data" :fallback="data.weather" />
        <div v-else-if="error" class="cp-note">{{ error }}</div>
      </PanelShell>
    </div>

    <Teleport to="#stage">
      <FarmDetailDrawer
        v-if="drawerFarmer"
        mode="farmer"
        overlay
        :farmer="drawerFarmer"
        @close="emit('farmer-close')"
        @pond-locate="pond => emit('pond-locate', pond)"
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
      <FarmHeaderActions count="12个村站" title="尾水监测" more @more="tailRef?.openSelector()" />
    </template>
    <TailWaterTab ref="tailRef" />
  </PanelShell>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { storeToRefs } from 'pinia'
import PanelShell from '@/components/panel/PanelShell.vue'
import { useChainStore } from '@/stores/chain'
import { useFarmChain } from './useFarmChain'
import FarmKpiGrid from './components/FarmKpiGrid.vue'
import TownAreaRank from './components/TownAreaRank.vue'
import WaterQualityStation from './components/WaterQualityStation.vue'
import TailWaterTab from './components/TailWaterTab.vue'
import WeatherTab from './components/WeatherTab.vue'
import FarmHeaderActions from './components/FarmHeaderActions.vue'
import FarmDetailDrawer from './components/FarmDetailDrawer.vue'
import type { FarmLayerKey, FarmerPondRef, FarmerRecord } from './types'

defineProps<{
  /** 地图点击养殖户后打开的档案，浮在右侧面板之上展示 */
  drawerFarmer?: FarmerRecord | null
}>()

const emit = defineEmits<{
  notify: [message: string]
  'toggle-layer': [key: string, label: string]
  'farmer-close': []
  'pond-locate': [pond: FarmerPondRef]
  'water-quality-locate': [payload: { lon: number; lat: number; zoom: number; label: string }]
}>()

const { data, error, waterQualityError } = useFarmChain()
const { hiddenLayers } = storeToRefs(useChainStore())
const waterStationRef = ref<InstanceType<typeof WaterQualityStation> | null>(null)
const tailRef = ref<InstanceType<typeof TailWaterTab> | null>(null)

/** 可叠加到地图的 KPI 图层：养殖面积、养殖网箱已无地图点位，仅保留数值展示 */
const TOGGLE_LAYERS: FarmLayerKey[] = ['farmer', 'pond']

/** KPI 开启态：与地图图层可见性同源（养殖户还受图层面板 subject 开关约束） */
const activeKeys = computed<FarmLayerKey[]>(() =>
  TOGGLE_LAYERS.filter(key =>
    key === 'farmer'
      ? !hiddenLayers.value.includes('farmer') && !hiddenLayers.value.includes('subject')
      : !hiddenLayers.value.includes(key),
  ),
)

const stationCount = computed(() => data.value?.waterQuality.devices.length ?? 0)

function onToggleLayer(key: string, label: string) {
  if (!TOGGLE_LAYERS.includes(key as FarmLayerKey)) return
  emit('toggle-layer', key, label)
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
/* 左栏按 6:4 分配：健康养殖 6 份、气象服务 4 份（gap 由容器单独扣除） */
.cp-farm-left-col > .card.panel-shell:first-child {
  flex: 6 1 0;
  min-height: 0;
}
.cp-farm-left-col > .card.panel-shell:last-child {
  flex: 4 1 0;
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
  padding: 1px 12px;
  font-size: 16px;
  line-height: 24px;
  color: #164387;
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
.cp-farm-left-col .panel-body.cp-farmweather .cp-wx-ico img {
  width: 56px;
  height: 56px;
  object-fit: contain;
}
.cp-farm-left-col .panel-body.cp-farmweather .cp-wx-grid {
  flex: 1 1 auto;
  grid-template-rows: repeat(2, minmax(0, 1fr));
  gap: 8px;
  margin-top: 10px;
}
.cp-farm-left-col .panel-body.cp-farmweather .cp-wx-grid > div {
  box-sizing: border-box;
  padding: 8px;
  border: 1px solid #bfe0f7;
  border-radius: 5px;
  background: linear-gradient(180deg, #ffffffeb, #eaf6ffd9);
  box-shadow: inset 0 -2px 0 #bfe0f7;
}
/* KPI：标签在上、数值在下，白底渐变卡 */
.cp-farm-left-col .cp-kpi {
  height: 76px;
  padding: 0 12px;
  gap: 12px;
  border: 1px solid #bfe0f7;
  border-radius: 6px;
  background: linear-gradient(180deg, #ffffff, #eaf6ff);
  box-shadow: inset 0 -3px 0 #bfe0f7;
}
.cp-farm-left-col .cp-kpi-ico {
  width: 44px;
  height: 44px;
  padding: 0;
  border: 0;
  background: transparent;
}
.cp-farm-left-col .cp-kpi-main { gap: 2px; }
.cp-farm-left-col .cp-kpi-main span {
  font-size: 18px;
  font-weight: 700;
  color: #164387;
}
.cp-farm-left-col .cp-kpi-main b { color: #2371f7; }
/* 气象指标逐格着色 */
.cp-farm-left-col .cp-wx-tone-blue b { color: #2371f7; }
.cp-farm-left-col .cp-wx-tone-green b { color: #11ca14; }
.cp-farm-left-col .cp-wx-tone-orange b { color: #ff7b00; }
.cp-farm-left-col .cp-wx-tone-red b { color: #ff4f52; }
.cp-farm-left-col .cp-wx-tone-purple b { color: #8b5cf6; }

/* 字号白名单：健康养殖专题仅使用 16 / 18 / 22px */
.cp-farm-left-col .cp-kpi span,
.cp-farm-left-col .cp-kpi b small,
.cp-farm-left-col .farm-rank-hd span:last-child,
.cp-farm-left-col .farm-rank-tag,
.cp-farm-left-col .farm-rank-name,
.cp-farm-left-col .farm-rank-value small,
.cp-farm-left-col .cp-wx-meta span,
.cp-farm-left-col .cp-wx-meta em,
.cp-farm-left-col .cp-wx-temp small,
.cp-farm-left-col .cp-wx-grid span,
.cp-farm-left-col .cp-wx-grid i,
.farm-header-badge,
#chain-panel .farm-header-count,
#chain-panel .farm-header-more,
#chain-panel .wqs-select i,
#chain-panel .wqs-updated,
#chain-panel .wqs-options button,
#chain-panel .wqs-views button,
#chain-panel .wqs-state,
#chain-panel .wqs-tr,
#chain-panel .farm-metric-label,
#chain-panel .farm-metric-value i,
#chain-panel .farm-trend-legend button,
#chain-panel .twm-select-btn i,
#chain-panel .twm-updated,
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
.cp-farm-left-col .cp-kpi b,
.cp-farm-left-col .cp-wx-temp b,
.cp-farm-left-col .cp-wx-grid b,
#chain-panel .farm-metric-value b {
  font-size: 22px !important;
}
.cp-farm-left-col .farm-rank-hd,
.cp-farm-left-col .farm-rank-hd em,
.cp-farm-left-col .farm-rank-value,
.cp-farm-left-col .cp-wx-temp span,
#chain-panel .wqs-select b,
#chain-panel .wqs-hd > span,
#chain-panel .twm-select-btn b,
#chain-panel .twm-hd > span {
  font-size: 18px !important;
}
body.dark .farm-header-badge {
  background: #0a2a52cc;
  border-color: #1b5a93;
  color: #bfe7ff;
}
</style>
