<template>
  <div id="stage" ref="stageRef">
    <div id="map">
      <MapView
        ref="mapRef"
        :region-stats="key === 'farm'"
        :disposal-points="key === 'safe' ? disposalPoints : undefined"
        @disposal-click="safetyPanelRef?.onSelectEvent($event)"
        @subject-click="onSubjectClick"
        @proc-click="onProcClick"
        @farmer-open="onFarmerOpen"
      />
      <div id="base-tint"></div>
    </div>
    <div class="map-shade"></div>

    <AppHeader @theme-change="onThemeChange" @portal="goPortal" @resource-overview="layerOpen = !layerOpen" />

    <RegionFilter :selected="town" @select="onTownChange" />

    <div
      id="chain-panel"
      ref="panelRef"
      class="topic-panel cp-panel-host"
      :class="{ 'cp-seed-host': key === 'seed' }"
    >
      <SeedChainPanel
        v-if="key === 'seed'"
        ref="seedPanelRef"
        @locate="locate"
        @subject-select="onSubjectSelect"
      />
      <FarmChainPanel
        v-else-if="key === 'farm'"
        :drawer-farmer="drawerFarmer"
        :member-list-open="memberListOpen"
        :member-active-id="memberActiveId"
        @toggle-layer="onPanelLayer"
        @farmer-close="closeFarmerDrawer"
        @pond-locate="onPondLocate"
        @water-quality-locate="locate"
        @notify="toast"
        @member-list-open="openMemberList"
        @member-list-close="closeMemberList"
        @member-select="onMemberSelect"
      />
      <ProcessChainPanel v-else-if="key === 'proc'" ref="procPanelRef" @company-select="onCompanySelect" />
      <SaleChainPanel v-else-if="key === 'sale'" />
      <SafetyChainPanel
        v-else-if="key === 'safe'"
        ref="safetyPanelRef"
        @notify="toast"
        @locate="locate"
        @disposal-points="disposalPoints = $event"
      />
      <ServiceChainPanel v-else-if="key === 'serv'" @notify="toast" />
    </div>

    <MapLayers
      v-model:open="layerOpen"
      :mode="basemapMode"
      :switching="mapRef?.switching ?? false"
      :xt="mapRef?.xtEnabled ?? false"
      :catalog="mapRef?.catalogEnabled ?? {}"
      @toggle="onLayerToggle"
      @zoom="mapRef?.zoomBy($event)"
      @reset="resetMap"
      @basemap="mapRef?.setMode($event)"
      @xt="mapRef?.setXtVisible($event)"
      @catalog="(id, on) => mapRef?.setCatalogVisible(id, on)"
    />

    <TopicDock :active="key" />
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import MapView from '@/components/map/MapView.vue';
import { useChainStore, type ChainKey } from '@/stores/chain';
import { useRegionStore } from '@/stores/region';
import { useThemeStore } from '@/stores/theme';
import { toast } from '@/utils/toast';
import { env } from '@/config/env';
import { TOWNS } from '@/modules/region-filter/config';
import { SEGMENTS } from '@/modules/chain-nav/config';
import AppHeader from '@/modules/app-header/AppHeader.vue';
import RegionFilter from '@/modules/region-filter/RegionFilter.vue';
import MapLayers from '@/modules/map-layers/MapLayers.vue';
import TopicDock from '@/modules/topic-dock/TopicDock.vue';
import SeedChainPanel from '@/modules/seed-chain/Panel.vue';
import FarmChainPanel from '@/modules/farm-chain/Panel.vue';
import ProcessChainPanel from '@/modules/process-chain/Panel.vue';
import SaleChainPanel from '@/modules/sale-chain/Panel.vue';
import SafetyChainPanel from '@/modules/safety-chain/Panel.vue';
import ServiceChainPanel from '@/modules/service-chain/Panel.vue';
import type { BreedingSubject } from '@/modules/seed-chain/types';
import type { FarmerPondRef, FarmerRecord } from '@/modules/farm-chain/types';
import type { ProcessCompany } from '@/modules/process-chain/types';
import type { DisposalRow } from '@/api/modules/detection-disposals';

const route = useRoute();
const chain = useChainStore();
const region = useRegionStore();
const theme = useThemeStore();

const stageRef = ref<HTMLElement | null>(null);
const panelRef = ref<HTMLElement | null>(null);
const mapRef = ref<InstanceType<typeof MapView> | null>(null);
/** 图层面板：由右上角「资源全景」控制显隐 */
const layerOpen = ref(false);
/** 两个专题面板暴露「按企业选中」：地图点选时驱动右侧详情与左侧列表 */
const seedPanelRef = ref<InstanceType<typeof SeedChainPanel> | null>(null);
const procPanelRef = ref<InstanceType<typeof ProcessChainPanel> | null>(null);
const safetyPanelRef = ref<InstanceType<typeof SafetyChainPanel> | null>(null);
const disposalPoints = ref<DisposalRow[]>([]);
const basemapMode = computed(() => mapRef.value?.mode ?? 'imagery');

const key = computed<ChainKey>(() => {
  const value = String(route.params.key ?? '');
  const matched = SEGMENTS.find(item => item.k === value);
  return matched ? matched.k : 'seed';
});
watch(key, () => { disposalPoints.value = []; }, { flush: 'sync' });
const town = ref('全市');
const drawerFarmer = ref<FarmerRecord | null>(null);
/** 右侧浮层：会员列表 ← 会员详情，二者互斥；关闭详情时可回到列表 */
const memberListOpen = ref(false);
const memberActiveId = ref('');
const memberListReturn = ref(false);

function resetMemberPanels() {
  memberListOpen.value = false;
  memberActiveId.value = '';
  memberListReturn.value = false;
}

function openMemberList() {
  drawerFarmer.value = null;
  memberListReturn.value = false;
  memberListOpen.value = true;
}

function closeMemberList() {
  resetMemberPanels();
}

/** 列表选中会员：切换到详情，返回时恢复列表与选中行 */
function onMemberSelect(farmer: FarmerRecord) {
  memberActiveId.value = farmer.id;
  memberListReturn.value = true;
  memberListOpen.value = false;
  drawerFarmer.value = farmer;
}

function fit() {
  const el = stageRef.value;
  if (!el) return;
  el.style.transform = `scale(${window.innerWidth / 1920},${window.innerHeight / 1080})`;
}

function onThemeChange(mode: 'light' | 'dark') {
  toast(mode === 'dark' ? '已切换：指挥大屏深色主题' : '已切换：门户浅色主题');
}

function goPortal() {
  const url = env.portalUrl.trim();
  if (!url) {
    toast('未配置门户地址，请联系管理员');
    return;
  }
  window.location.href = url;
}

function resetMap() {
  mapRef.value?.resetView();
  mapRef.value?.clearRegion();
  mapRef.value?.clearPopup();
  chain.resetOverlayLayers();
  drawerFarmer.value = null;
  resetMemberPanels();
  town.value = '全市';
  toast('已复位：仙桃市全域视图');
}

function onLayerToggle(key: string, on: boolean, name: string) {
  chain.setLayer(key, on);
  toast((on ? '已叠加图层：' : '已隐藏图层：') + name);
}

/** 「养」面板 KPI 四格：切换对应叠加图层（养殖户 / 面积 / 塘口 / 网箱，可同时开启） */
function onPanelLayer(layerKey: string, label: string) {
  const on = !chain.hiddenLayers.includes(layerKey);
  if (on) {
    chain.setLayer(layerKey, false);
    toast('已收起图层：' + label);
    return;
  }
  chain.setLayer(layerKey, true);
  if (layerKey === 'farmer') chain.setLayer('subject', true);
  toast('已在图上叠加：' + label);
}

function locate(payload: { lon: number; lat: number; zoom: number; label: string }) {
  mapRef.value?.flyTo(payload.lon, payload.lat, payload.zoom);
  toast('已定位：' + payload.label);
}

function onSubjectSelect(subject: BreedingSubject) {
  mapRef.value?.selectSubject(subject, true);
  const rate = subject.breedingQty ? (subject.survivalQty / subject.breedingQty) * 100 : 0;
  toast(`已定位：${subject.name} · ${subject.town} · 存活率 ${rate.toFixed(1)}%`);
}

/** 地图点选后让左侧列表滚到选中行（选中态由面板自身的 active 维护） */
function revealActiveRow() {
  const root = stageRef.value?.querySelector<HTMLElement>('#chain-panel') ?? panelRef.value;
  root?.querySelector<HTMLElement>('.cp-tr.active')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}

/** 地图点选繁育主体：右侧详情与左侧列表同步切换，不触发二次飞行 */
async function onSubjectClick(subject: BreedingSubject) {
  seedPanelRef.value?.selectBySubject(subject);
  await nextTick();
  revealActiveRow();
}

/** 地图点选加工企业：右侧详情与左侧列表同步切换，不触发二次飞行 */
async function onProcClick(company: ProcessCompany) {
  procPanelRef.value?.selectByCompany(company);
  await nextTick();
  revealActiveRow();
}

function onCompanySelect(company: ProcessCompany, index: number) {
  mapRef.value?.openProc(company, index, true);
  toast(`已定位：${company.name}`);
}

function onFarmerOpen(farmer: FarmerRecord) {
  drawerFarmer.value = farmer;
  memberListOpen.value = false;
  memberListReturn.value = false;
}

function closeFarmerDrawer() {
  drawerFarmer.value = null;
  mapRef.value?.clearSelection();
  // 从列表进入的详情，关闭后回到列表（保留选中行）
  if (memberListReturn.value) {
    memberListReturn.value = false;
    memberListOpen.value = true;
  }
}

function onPondLocate(pond: FarmerPondRef) {
  mapRef.value?.focusPond(pond.id, pond.lon, pond.lat);
}

function onTownChange(name: string) {
  town.value = name;
  if (name === '全市') {
    mapRef.value?.clearRegion();
    mapRef.value?.resetView();
    toast('已恢复全市视图');
    return;
  }
  if (mapRef.value?.focusDivision(name)) {
    toast(`已切换区划：${name}`);
    return;
  }
  mapRef.value?.clearRegion();
  const target = TOWNS.find(item => item.n === name);
  if (target) {
    mapRef.value?.flyTo(target.lon, target.lat, 16000);
    toast(`已聚焦 ${name}`);
    return;
  }
  toast(`暂无 ${name} 的中心点，未执行定位`);
}

watch(
  () => region.selected,
  selected => {
    town.value = selected?.name ?? '全市';
  },
);

watch(
  () => mapRef.value?.divisionError,
  message => {
    if (message) toast(message);
  },
);

watch(
  () => mapRef.value?.error,
  message => {
    if (message) toast(message);
  },
);

watch(
  key,
  async () => {
    chain.setActive(key.value);
    drawerFarmer.value = null;
    resetMemberPanels();
    mapRef.value?.clearSelection();
    await nextTick();
    const body = panelRef.value?.querySelector('.cp-body') as HTMLElement | null;
    if (body) body.scrollTop = 0;
  },
  { immediate: true },
);

onMounted(() => {
  document.body.classList.add('map-only');
  theme.setTheme(theme.mode);
  fit();
  window.addEventListener('resize', fit);
});

onBeforeUnmount(() => {
  window.removeEventListener('resize', fit);
  document.body.classList.remove('map-only');
});
</script>

