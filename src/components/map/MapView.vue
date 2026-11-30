<template>
  <div ref="mapRef" class="map-view">
    <RegionStatCards
      v-if="props.regionStats && !hiddenLayers.includes('subject')"
      :cards="regionStatCards"
    />
    <!-- 档案弹窗：仅塘口保留气泡；繁育主体 / 加工企业点位只联动右侧面板 -->
    <div
      v-if="activePopup?.kind === 'pond'"
      ref="popWrap"
      class="subject-pop-wrap"
      :style="popStyle"
    >
      <ArchivePopup
        :popup="activePopup"
        :above="popAbove"
        :caret="popCaret"
        @close="clearPopup"
        @farmer-open="openFarmerFromPond"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, reactive, ref, watch } from 'vue';
import { storeToRefs } from 'pinia';
import { useEelMap } from './useEelMap';
import { useBusinessLayers } from './useBusinessLayers';
import { useDisposalMarkers } from './useDisposalMarkers';
import type { DisposalRow } from '@/api/modules/detection-disposals';
import { useAdministrativeDivisions } from './useAdministrativeDivisions';
import { useCommunityBoundaries } from './useCommunityBoundaries';
import { COMMUNITY_LAYER, TOWNSHIP_LAYER } from '@/modules/map-layers/catalog';
import { useChainStore } from '@/stores/chain';
import { useRegionStore } from '@/stores/region';
import ArchivePopup from './ArchivePopup.vue';
import RegionStatCards from './RegionStatCards.vue';
import { useRegionStatCards, type RegionStatLevel } from './useRegionStatCards';
import type { BreedingSubject } from '@/modules/seed-chain/types';
import type { ProcessCompany } from '@/modules/process-chain/types';
import type { FarmerRecord } from '@/modules/farm-chain/types';
import type { MapPick, PopupState } from './businessTypes';
import { openWaterQualityDetail } from '@/modules/farm-chain/waterQualitySelection';
import { openTailWaterDevice } from '@/modules/farm-chain/tailWaterSelection';
import { unionDivisionOutlines } from './administrativeDivisions';
import { useFarmerSelection } from './useFarmerSelection';
import { toast } from '@/utils/toast';

const mapRef = ref<HTMLElement | null>(null);
const {
  viewer, error, mode, switching, setMode, flyTo, zoomBy, resetView,
  xtEnabled, setXtVisible, catalogEnabled, setCatalogVisible, applyBoundary, loadLocalBoundaryFallback,
} = useEelMap(mapRef);

const chain = useChainStore();
const region = useRegionStore();
const { active: activeChain, hiddenLayers } = storeToRefs(chain);

const props = defineProps<{
  /** 首页总览：只渲染行政区区划气泡，不加载任何业务图层 */
  bubblesOnly?: boolean;
  /** 显示区划统计卡片：全市显示乡镇四指标，放大到镇显示村级四指标 */
  regionStats?: boolean;
  disposalPoints?: DisposalRow[];
}>();

const emit = defineEmits<{
  /** 点击地图上的繁育主体「供」点位 */
  'subject-click': [subject: BreedingSubject];
  /** 点击地图上的加工企业「加」点位（用于右侧名录反高亮） */
  'proc-click': [company: ProcessCompany, index: number];
  /** 点击养殖户点位 / 塘口弹窗反查（用于打开养殖户抽屉） */
  'farmer-open': [farmer: FarmerRecord];
  'disposal-click': [row: DisposalRow];
}>();

const onDisposalPick = useDisposalMarkers(viewer, () => props.disposalPoints ?? [], row => emit('disposal-click', row));

/** 弹窗状态：当前仅塘口保留档案气泡；其余点位只做选中与面板联动 */
const activePopup = ref<PopupState | null>(null);
const popWrap = ref<HTMLElement | null>(null);
/** 气泡左上角的地图坐标（left / top 直接落地，尖角朝向由 popAbove 控制） */
const popPos = ref({ left: 0, top: 0 });
const popAbove = ref(false);
const popCaret = ref('50%');
/** 收敛时压缩后的介绍高度（0 表示沿用组件默认 150px） */
const popDescH = ref(0);
const popStyle = computed(() => ({
  left: `${popPos.value.left}px`,
  top: `${popPos.value.top}px`,
  transform: 'translateX(-50%)',
  ...(popDescH.value ? { '--pop-desc-h': `${popDescH.value}px` } : {}),
}));

/** 健康养殖三级缩放：乡镇统计 → 村级统计 → 村级养殖户点位（由统计卡片同步） */
const regionLevel = ref<RegionStatLevel>('district');
const activeDistrict = ref<string | null>(null);
const activeVillage = ref<string | null>(null);

const business = useBusinessLayers(
  viewer,
  activeChain,
  hiddenLayers,
  {
    onPick: handlePick,
    onUnregisteredPick: onDisposalPick,
    enabled: computed(() => !props.bubblesOnly),
    regionLevel,
    activeDistrict,
    activeVillage,
  },
);
const farmerSelection = useFarmerSelection(viewer);
let pondRequest = 0;
/** 各类点位的选中态分组：与图层开关联动 */
const SELECTION_GROUPS: Record<PopupState['kind'], string[]> = {
  seed: ['seed'],
  proc: ['factory'],
  pond: ['pond'],
};

/** 区划标签只显示乡镇名称，不再拼接问题数 */
const townEnabled = computed(() => !!TOWNSHIP_LAYER && !!catalogEnabled.value[TOWNSHIP_LAYER.id]);
const communityEnabled = computed(() => !!COMMUNITY_LAYER && !!catalogEnabled.value[COMMUNITY_LAYER.id]);
const { divisions, focus, error: divisionError } = useAdministrativeDivisions(
  viewer,
  {
    labels: computed(() => !props.regionStats),
    visible: townEnabled,
  },
);
useCommunityBoundaries(viewer, divisions, communityEnabled);

/** 区划统计卡片：全市乡镇级 / 放大到镇村级，随相机层级自动切换 */
const {
  cards: regionStatCards,
  level: cardLevel,
  activeDistrict: cardDistrict,
  activeVillage: cardVillage,
} = useRegionStatCards(
  viewer,
  divisions,
  computed(() => !!props.regionStats),
);

// 业务图层按同一层级切换点位显隐：点位级只显示当前村养殖户
watch(cardLevel, value => { regionLevel.value = value; }, { immediate: true });
watch(cardDistrict, value => { activeDistrict.value = value; }, { immediate: true });
watch(cardVillage, value => { activeVillage.value = value; }, { immediate: true });

/**
 * 市界白线与外围遮罩：优先用 WFS 乡镇面 union 生成，几何与乡镇轮廓天然重合；
 * 只有 WFS 不可达时才回退本地 GeoJSON（回退态可能与真实市界存在偏移）。
 */
watch(divisions, list => {
  if (!list.length) return;
  const areas = unionDivisionOutlines(list);
  if (areas.length) applyBoundary(areas, 'wfs');
  else console.warn('[map] WFS 乡镇面合并市界失败，保留乡镇轮廓、暂不绘制市界白线');
}, { immediate: true });

watch(divisionError, message => {
  if (message && !divisions.value.length) void loadLocalBoundaryFallback();
}, { immediate: true });

/** 按名称选中乡镇区划并定位；区划服务未连通时返回 false */
function focusDivision(name: string) {
  const division = divisions.value.find(item => item.name === name);
  if (!division) return false;
  region.select(division);
  return true;
}

/** 弹窗锚点经纬度 */
function anchorOf(popup: PopupState): { lon: number; lat: number } {
  switch (popup.kind) {
    case 'seed': return { lon: popup.subject.lon, lat: popup.subject.lat };
    case 'proc': return { lon: popup.company.lon, lat: popup.company.lat };
    case 'pond': return { lon: popup.pond.lon, lat: popup.pond.lat };
  }
}

/** 世界坐标 → 画布内像素（1920×1080 舞台坐标），与 Cesium 画布 1:1 */
function project(lon: number, lat: number): { x: number; y: number } | null {
  const v = viewer.value;
  const sdk = window.Cesium;
  if (!v || v.isDestroyed() || !sdk || !Number.isFinite(lon) || !Number.isFinite(lat)) return null;
  const win = sdk.SceneTransforms.worldToWindowCoordinates(
    v.scene,
    sdk.Cartesian3.fromDegrees(lon, lat, 2),
  );
  if (!win || !Number.isFinite(win.x) || !Number.isFinite(win.y)) return null;
  return { x: win.x, y: win.y };
}

/** 贴边避让：弹窗不压左右两翼卡片；上/下都放不下时只在企业气泡里收敛（原型 placePop） */
async function placePop() {
  const popup = activePopup.value;
  if (!popup) return;
  const anchor = anchorOf(popup);
  const p = project(anchor.lon, anchor.lat);
  if (!p) return;
  popDescH.value = 0;
  await nextTick();
  let w = popWrap.value?.offsetWidth || 326;
  let h = popWrap.value?.offsetHeight || 300;
  const L = 474, R = 1414, TOP = 196;
  /**
   * 收敛安全区（#map 坐标，舞台顶部 80px + 标题栏/筛选条以下、底部导航条以上）：
   * 舞台 y=180 以上是标题栏与「全市 / 年度」筛选条，y=966 起是底部环节导航，
   * 气泡四边落在 [100, 886] 内即不遮挡二者。
   */
  const SAFE_TOP = 100, SAFE_BOTTOM = 886;

  let dx = 0;
  const desiredLeft = p.x - w / 2;
  if (desiredLeft < L) dx = L - desiredLeft;
  if (desiredLeft + w + dx > R) dx -= (desiredLeft + w + dx - R);

  const above = p.y - h - 20 < TOP;
  let top = above ? p.y + 20 : p.y - h - 20;

  // 种苗 / 精深加工企业气泡：上下都放不下时收敛进安全区，不翻到屏外
  if (popup.kind === 'seed' || popup.kind === 'proc') {
    const room = SAFE_BOTTOM - SAFE_TOP;
    if (h > room) {
      // 只压缩原本就内部滚动的企业介绍，其余区块保持完整
      popDescH.value = Math.max(60, 150 - (h - room));
      await nextTick();
      w = popWrap.value?.offsetWidth || w;
      h = popWrap.value?.offsetHeight || h;
    }
    top = Math.min(Math.max(top, SAFE_TOP), Math.max(SAFE_TOP, SAFE_BOTTOM - h));
    popAbove.value = p.y - top <= top + h - p.y;
  } else {
    popAbove.value = above;
  }

  popPos.value = { left: p.x + dx, top };
  popCaret.value = `${Math.max(14, Math.min(w - 14, w / 2 - dx))}px`;
}

/** 点位选中：塘口保留档案气泡；加工企业只做选中光晕 + 右侧面板联动 */
function openArchive(popup: Exclude<PopupState, { kind: 'seed' }>, fly = false) {
  activePopup.value = popup.kind === 'pond' ? popup : null;
  const anchor = anchorOf(popup);
  if (popup.kind === 'pond') business.selectPond(popup.pond);
  else business.setSelectionPoint(anchor.lon, anchor.lat, 60, SELECTION_GROUPS[popup.kind]);
  if (popup.kind === 'proc') emit('proc-click', popup.company, popup.index);
  if (activePopup.value) void placePop();
  if (fly) flyTo(anchor.lon, anchor.lat, 6000);
}

/**
 * 打开养殖户档案：由右侧抽屉承载，这里只负责关掉其它弹窗、
 * 显示独立的人员标记，并异步补齐详情与塘口清单。
 * 使用 reactive 代理，抽屉能随接口数据回填自动刷新。
 */
function openFarmer(farmer: FarmerRecord, fly = false) {
  clearPopup();
  const target = reactive(farmer);
  // 先通知档案打开：选中态绘制属于辅助展示，任何异常都不能阻断抽屉弹出
  emit('farmer-open', target);
  try {
    farmerSelection.select(target);
    void business.loadFarmerProfile(target);
    void showFarmerPonds(target);
  } catch (error) {
    console.error('[farmer] 选中态绘制失败', error);
  }
  if (
    fly &&
    Number.isFinite(target.lon) &&
    Number.isFinite(target.lat) &&
    !(target.lon === 0 && target.lat === 0)
  ) {
    flyTo(target.lon, target.lat, 6000);
  }
}

async function showFarmerPonds(farmer: FarmerRecord) {
  if (!farmerSelection.isCurrent(farmer)) return;
  const request = ++pondRequest;
  await business.loadFarmerPonds(farmer);
  // 切换或关闭户档后，迟到的塘口响应不能重新打开图层。
  if (request !== pondRequest || !farmerSelection.isCurrent(farmer)) return;
  const count = farmerSelection.showPonds();
  if (!count && farmer.pondsState === 'error') {
    toast('塘口加载失败，请点击塘口数量重试');
  } else if (count === 0) {
    toast('该养殖户暂无可上图的塘口面');
  }
}

/** 统一处理地图点位拾取 */
function handlePick(pick: MapPick) {
  switch (pick.type) {
    case 'seed':
      selectSubject(pick.subject);
      break;
    case 'proc':
      openArchive({ kind: 'proc', company: pick.company, index: pick.index });
      break;
    case 'farmer':
      openFarmer(pick.farmer);
      break;
    case 'pond':
      openArchive({ kind: 'pond', pond: pick.pond });
      break;
    case 'waterQuality':
      activePopup.value = null;
      openWaterQualityDetail(pick.device);
      business.setSelectionPoint(
        pick.device.longitude ?? 0,
        pick.device.latitude ?? 0,
        60,
        ['waterQuality'],
      );
      break;
    case 'tailwater':
      activePopup.value = null;
      // 「尾」字点位点击：切到右侧尾水页签对应村站，并给出同组选中光晕
      openTailWaterDevice(pick.point.deviceId);
      business.setSelectionPoint(pick.point.lon, pick.point.lat, 52, ['tailwater']);
      break;
  }
}

/** 选中繁育主体：高亮点位 + 右侧面板联动，不弹地图气泡（fly=true 时同步飞行定位） */
function selectSubject(subject: BreedingSubject, fly = false) {
  activePopup.value = null;
  business.setSelectedSubject(subject);
  emit('subject-click', subject);
  if (fly) flyTo(subject.lon, subject.lat, 6000);
}

/** 右侧加工企业名录 → 地图定位 + 企业档案（原型 selectProc） */
function openProc(company: ProcessCompany, index: number, fly = false) {
  openArchive({ kind: 'proc', company, index }, fly);
}

/** 塘口弹窗反查 → 打开所属养殖户抽屉并定位 */
function openFarmerFromPond(farmer: FarmerRecord) {
  openFarmer(farmer, true);
}

/** 关掉弹窗与高亮 */
function clearPopup() {
  activePopup.value = null;
  clearSelection();
}

function clearSelection() {
  pondRequest++;
  farmerSelection.select(null);
  business.clearSelection();
}

/** 兼容旧调用名 */
function clearSubject() {
  clearPopup();
}

/** 相机飞行 / 交互后重新投影弹窗，避免点位移动导致弹窗脱锚 */
let unbindPopupCamera: (() => void) | undefined;
let popupRaf = 0;
watch(viewer, v => {
  if (!v || v.isDestroyed() || !window.Cesium) return;
  v.scene.camera.moveEnd.addEventListener(() => {
    if (activePopup.value) void placePop();
  });
  // 平移/滚轮缩放过程中也跟随锚点；rAF 节流，每帧最多重排一次
  unbindPopupCamera = v.scene.camera.changed.addEventListener(() => {
    if (!activePopup.value || popupRaf) return;
    popupRaf = requestAnimationFrame(() => {
      popupRaf = 0;
      if (activePopup.value) void placePop();
    });
  });
}, { immediate: true });

onBeforeUnmount(() => {
  pondRequest++;
  if (popupRaf) cancelAnimationFrame(popupRaf);
  unbindPopupCamera?.();
});

/**
 * 环节切换镜头联动（原型 applySegMap）：
 * 种 → fit 11 家繁育主体；加 → fit 5 家加工企业；
 * 销 / 安 / 服 → 回到市域视野，专题实体随环节重绘自动清除。
 */
watch(activeChain, key => {
  clearPopup();
  if (key === 'seed') business.requestFit(['seed']);
  else if (key === 'proc') business.requestFit(['factory']);
  else if (key === 'sale' || key === 'safe' || key === 'serv') resetView();
});
watch(mode, () => {
  if (activePopup.value) void placePop();
});

defineExpose({
  error, divisionError, mode, switching, setMode, flyTo, zoomBy, resetView,
  focusDivision, focus, xtEnabled, setXtVisible, catalogEnabled, setCatalogVisible,
  clearRegion: () => region.clear(),
  selectSubject, openProc, openFarmer, clearPopup, clearSubject,
  showFarmerPonds, clearSelection,
  closeArchives: clearPopup,
});
</script>

<style scoped>
.map-view {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  overflow: hidden;
}
.map-view :deep(.cesium-viewer-bottom) {
  display: none !important;
}
.map-view :deep(.cesium-widget-credits) {
  display: none !important;
}
.subject-pop-wrap {
  position: absolute;
  z-index: 30;
  pointer-events: auto;
}
</style>
