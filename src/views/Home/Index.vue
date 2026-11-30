<template>
  <div id="stage" ref="stageRef">
    <div id="map">
      <MapView ref="mapRef" bubbles-only region-stats @farmer-open="onFarmerOpen" />
      <div id="base-tint"></div>
    </div>
    <div class="map-shade"></div>

    <AppHeader @theme-change="onThemeChange" @portal="goPortal" @resource-overview="layerOpen = !layerOpen" />

    <RegionFilter :selected="town" @select="onTownChange" />

    <HomeOverview />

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

    <TopicDock :active="null" />

    <FarmDetailDrawer
      v-if="drawerFarmer"
      :farmer="drawerFarmer"
      @close="closeFarmerDrawer"
      @pond-locate="onPondLocate"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import MapView from '@/components/map/MapView.vue';
import { useChainStore } from '@/stores/chain';
import { useRegionStore } from '@/stores/region';
import { useThemeStore } from '@/stores/theme';
import { toast } from '@/utils/toast';
import { env } from '@/config/env';
import { TOWNS } from '@/modules/region-filter/config';
import AppHeader from '@/modules/app-header/AppHeader.vue';
import RegionFilter from '@/modules/region-filter/RegionFilter.vue';
import MapLayers from '@/modules/map-layers/MapLayers.vue';
import HomeOverview from '@/modules/home-overview/HomeOverview.vue';
import TopicDock from '@/modules/topic-dock/TopicDock.vue';
import FarmDetailDrawer from '@/modules/farm-chain/components/FarmDetailDrawer.vue';
import type { FarmerPondRef, FarmerRecord } from '@/modules/farm-chain/types';

const chain = useChainStore();
const region = useRegionStore();
const theme = useThemeStore();

const stageRef = ref<HTMLElement | null>(null);
const mapRef = ref<InstanceType<typeof MapView> | null>(null);
/** 图层面板：由右上角「资源全景」控制显隐 */
const layerOpen = ref(false);
/** 当前底图档位（矢量 / 影像），由 MapView 暴露 */
const basemapMode = computed(() => mapRef.value?.mode ?? 'imagery');

const town = ref('全市');
/** 当前打开的养殖户档案（点击养殖户点位 / 塘口反查） */
const drawerFarmer = ref<FarmerRecord | null>(null);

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
  // 省门户是独立站点，整页跳转，不走站内路由
  window.location.href = url;
}

function resetMap() {
  mapRef.value?.resetView();
  mapRef.value?.clearRegion();
  mapRef.value?.clearPopup();
  chain.resetOverlayLayers();
  drawerFarmer.value = null;
  town.value = '全市';
  toast('已复位：仙桃市全域视图');
}

function onLayerToggle(key: string, on: boolean, name: string) {
  chain.setLayer(key, on);
  toast((on ? '已叠加图层：' : '已隐藏图层：') + name);
}

/** 点击养殖户点位 / 塘口反查 → 打开养殖户抽屉 */
function onFarmerOpen(farmer: FarmerRecord) {
  drawerFarmer.value = farmer;
}

function closeFarmerDrawer() {
  drawerFarmer.value = null;
  mapRef.value?.clearSelection();
}

/** 抽屉塘口清单 → 地图定位并高亮（无坐标的塘口已在抽屉内提示，不会走到这里） */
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
  // 优先使用区划接口返回的乡镇面，选中后地图高亮、定位并按区划过滤业务点位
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
  // 接口返回的镇街可能不在前端中心点映射表中：不定位，仅轻提示，避免错误飞行
  toast(`暂无 ${name} 的中心点，未执行定位`);
}

// 地图点击区划 → 同步筛选下拉
watch(() => region.selected, selected => {
  town.value = selected?.name ?? '全市';
});

// 区划服务不可达时给出提示（与 cockpit 一致，依赖政务内网）
watch(() => mapRef.value?.divisionError, message => {
  if (message) toast(message);
});

// 底图服务异常：提示具体失败项与兜底方式
watch(() => mapRef.value?.error, message => {
  if (message) toast(message);
});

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

<style>
#app {
  width: 100vw;
  height: 100vh;
  overflow: hidden;
}
/* 点击无人机点位后，高亮视频监控卡片 */
.cp-live-focus {
  outline: 2px solid #2ed47a;
  outline-offset: 2px;
  animation: cp-live-focus 1s ease-out 2;
}
@keyframes cp-live-focus {
  0%,
  100% {
    box-shadow: 0 0 0 0 rgba(46, 212, 122, 0);
  }
  50% {
    box-shadow: 0 0 0 5px rgba(46, 212, 122, 0.45);
  }
}
</style>
