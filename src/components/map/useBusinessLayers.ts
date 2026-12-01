import { onBeforeUnmount, watch, type Ref } from 'vue';
import type { ChainKey } from '@/stores/chain';
import { useRegionStore } from '@/stores/region';
import { useThemeStore } from '@/stores/theme';
import { env } from '@/config/env';
import { getSeedChain } from '@/api/modules/seed-chain';
import type { BreedingSubject } from '@/modules/seed-chain/types';
import { getProcessChain } from '@/api/modules/process-chain';
import {
  HS_API_ENABLED,
  getAllUnqualifiedDetections,
  getMemberApply,
  getMemberApplyMapPoints,
  getPondLocationMapPoints,
  getPondLocationsByMember,
  type HsMemberApply,
  type HsPondLocation,
  type MemberApplyMapPoint,
} from '@/api/hs-api';
import type {
  FarmerRecord,
  PondRecord,
} from '@/modules/farm-chain/types';
import { memberPhotoList } from '@/modules/farm-chain/memberPhotos';
import {
  PIN_SIZE,
  LABELS,
  PIN_ENTERPRISE,
  PIN_ENTERPRISE_SIZE,
  PIN_SELECT_RING,
  PIN_PROC,
  PIN_PROC_SIZE,
  PIN_FARMER_SQUARE,
  PIN_FARMER_UNQUALIFIED,
  PIN_SIZE_SMALL,
  PIN_MONITOR_SIZE,
  waterQualityPin,
  tailWaterPin,
  PIN_TW_SIZE,
  type LabelPreset,
} from './designMarkers';
import { getWaterQualityMapDevices } from '@/api/modules/iot-water-quality';
import { getTailWaterMapPoints } from '@/api/tailwater-map';
import { divisionContains } from './administrativeDivisions';
import { flyToPoint } from './cameraView';
import { pondPolygonsOf } from './pondGeometry';
import type { MapPick } from './businessTypes';
import { watchVisibleFarmerPoints } from './visibleFarmerPoints';

/** 业务实体仅使用 show 控制显隐 */
type MapEntity = { show: boolean };

/** 养殖户图层包含养殖类会员和分类尚未填写的会员。 */
const FARM_MEMBER_CATEGORIES = ['网箱养殖', '稻鳝共作'];

/* 会员照片地址解析已抽到 @/modules/farm-chain/memberPhotos.ts，
   地图户档与列表详情共用同一口径（见文件顶部 import）。 */

/** 手机号归一：去空格、横线等非数字字符，兼容 86 前缀 */
function normalizePhone(raw: unknown): string {
  const digits = String(raw ?? '').replace(/\D/g, '');
  return digits.replace(/^86(?=1\d{10}$)/, '');
}

/** 最近池塘检测不合格养殖户名单：电话 → 最新检测日期 / 名单记录条数 */
interface UnqualifiedMeta {
  latest: number;
  count: number;
}

/** 地图上标黄的养殖户上限 */
const MAX_UNQUALIFIED_FARMERS = 30;

let unqualifiedIndex: Promise<Map<string, UnqualifiedMeta>> | null = null;

/** 不合格标黄名单改走检测接口，不再读本地 pond-unqualified.json */
function loadUnqualifiedIndex(): Promise<Map<string, UnqualifiedMeta>> {
  if (!unqualifiedIndex) {
    unqualifiedIndex = getAllUnqualifiedDetections()
      .then(rows => {
        const index = new Map<string, UnqualifiedMeta>();
        for (const row of rows) {
          const phone = normalizePhone(row.phone);
          if (!phone) continue;
          const latest = Date.parse(row.detDate || '') || 0;
          const prev = index.get(phone);
          if (!prev || latest > prev.latest) index.set(phone, { latest, count: 1 });
        }
        return index;
      })
      .catch(() => new Map<string, UnqualifiedMeta>());
  }
  return unqualifiedIndex;
}

/** 点位 / 塘口接口结果缓存：缩放切层触发重绘时不重复分页拉全量 */
let memberPointsCache: Promise<MemberApplyMapPoint[]> | null = null;
let pondLocationsCache: Promise<HsPondLocation[]> | null = null;

function cachedMemberPoints(): Promise<MemberApplyMapPoint[]> {
  if (!memberPointsCache) {
    memberPointsCache = getMemberApplyMapPoints().catch(() => [] as MemberApplyMapPoint[]);
  }
  return memberPointsCache;
}

/** 命中户按最新检测日期倒序取前 30 户；日期相同按名单记录条数多优先，仍相同按手机号稳定排序 */
function pickFlaggedPhones(
  farmers: FarmerRecord[],
  index: Map<string, UnqualifiedMeta>,
): Set<string> {
  const seen = new Map<string, UnqualifiedMeta>();
  for (const farmer of farmers) {
    const phone = normalizePhone(farmer.tel);
    const meta = phone ? index.get(phone) : undefined;
    if (phone && meta && !seen.has(phone)) seen.set(phone, meta);
  }
  const ranked = [...seen.entries()]
    .sort((a, b) =>
      b[1].latest - a[1].latest
      || b[1].count - a[1].count
      || a[0].localeCompare(b[0]))
    .slice(0, MAX_UNQUALIFIED_FARMERS);
  return new Set(ranked.map(([phone]) => phone));
}

/** xthsyzt 养殖户打点 → 地图户档（真实字段优先，缺失字段留空不臆造） */
function farmerFromHsPoint(p: MemberApplyMapPoint): FarmerRecord | null {
  const category = (p.categoryName || '').trim();
  if (category && !FARM_MEMBER_CATEGORIES.includes(category)) return null;
  const lon = Number(p.longitude);
  const lat = Number(p.latitude);
  if (!Number.isFinite(lon) || !Number.isFinite(lat)) return null;
  return {
    id: `HS-M-${p.id}`,
    name: p.name,
    town: '',
    addr: p.address || p.orientation || '',
    type: p.categoryName || '',
    pond: Number(p.oriNumber) || 0,
    area: Number(p.area) || 0,
    cage: Number(p.cageNumber) || 0,
    sale: 0,
    tel: p.contactPhone || '',
    no: `HS-M-${p.id}`,
    lon,
    lat,
    memberId: p.id,
    source: 'xthsyzt:member-applies/map',
  };
}

/**
 * 塘口位置（hs_pond_location）→ 地图塘口档案。
 * 只渲染接口返回 geometry 的塘口（面要素）；没有几何的塘口不再用点图标兜底。
 */
function pondFromLocation(p: HsPondLocation, owner?: FarmerRecord): PondRecord | null {
  const polygons = pondPolygonsOf(p.geometry);
  const ring = polygons[0]?.[0];
  if (!ring) return null;
  const lon = Number((p.longitude || '').trim());
  const lat = Number((p.latitude || '').trim());
  if (!Number.isFinite(lon) || !Number.isFinite(lat) || (lon === 0 && lat === 0)) return null;
  return {
    id: `HS-PL-${p.id}`,
    no: p.number || `HS-PL-${p.id}`,
    farmId: '',
    owner: owner?.name || (p.memberId ? `会员 #${p.memberId}` : ''),
    town: p.district || '',
    addr: p.orientation || '',
    area: 0,
    cage: 0,
    ph: 0,
    status: '',
    lon,
    lat,
    ring,
    polygons,
    memberId: p.memberId || undefined,
    ownerFarmer: owner,
    source: 'xthsyzt:pond-locations',
  };
}

/** 塘口位置全量：分页接口每页 200 / 最多 50 页，确保不是只取第一页 */
/** 塘口地图打点：直接取 /pond-locations/map（仅返回有坐标塘口），不再分页拉列表 */
async function fetchAllPondLocations(): Promise<HsPondLocation[]> {
  const rows = await getPondLocationMapPoints();
  return rows.map(row => ({
    id: row.id,
    number: row.number,
    memberId: row.memberId,
    orientation: row.orientation,
    geometry: row.geometry,
    longitude: row.longitude,
    latitude: row.latitude,
    district: row.district,
    communityName: row.communityName,
  }));
}

function cachedPondLocations(): Promise<HsPondLocation[]> {
  if (!pondLocationsCache) {
    pondLocationsCache = fetchAllPondLocations().catch(() => [] as HsPondLocation[]);
  }
  return pondLocationsCache;
}

/**
 * 会员的网箱数量：/member-applies 详情已直接返回 number，无需再按姓名反查。
 * 该函数仅保留为详情接口缺字段时的兜底入口。
 */
function applyCageOf(member: HsMemberApply): number | null {
  const value = Number(member.number);
  return Number.isFinite(value) ? value : null;
}

/** 实体显隐分组：KPI 开关与图层面板开关都通过 groups 生效 */
interface LayerEntity {
  e: MapEntity;
  groups: string[];
  lon?: number;
  lat?: number;
}

export interface BusinessLayerOptions {
  onPick?: (pick: MapPick) => void;
  onUnregisteredPick?: (id: string) => void;
  /** 是否绘制业务图层；false 时只保留底图与区划（首页总览用） */
  enabled?: Ref<boolean>;
  /** 保留乡镇 → 村组 → 点位的缩放层级。 */
  farmerPointsEnabled?: Ref<boolean>;
}

export function useBusinessLayers(
  viewer: Ref<MapViewer | undefined>,
  activeChain: Ref<ChainKey>,
  hiddenLayers: Ref<string[]>,
  options: BusinessLayerOptions = {},
) {
  let added: LayerEntity[] = [];
  let syncFarmerVisibility: (() => void) | undefined;
  let stopFarmerPoints: (() => void) | undefined;
  let latestRequest = 0;
  let clickHandler: MapScreenSpaceEventHandler | undefined;
  /** 实体 id → 业务数据，供点击命中后回调 */
  const pickIndex = new Map<string, MapPick>();
  /** 选中态实体（点光晕 / 面高亮）及其显隐分组 */
  let selectionEntities: MapEntity[] = [];
  let selectionGroups: string[] | null = null;
  /** 环节切换后待执行的镜头 fit（数据异步渲染完成后消费） */
  let pendingFitGroups: string[] | null = null;
  const region = useRegionStore();
  const theme = useThemeStore();

  function register(id: string, pick: MapPick) {
    pickIndex.set(id, pick);
  }

  /** 点击点位：统一查 pickIndex，回调给 MapView 决定弹窗/抽屉/视频联动 */
  function bindClick(v: MapViewer) {
    clickHandler?.destroy();
    clickHandler = undefined;
    const sdk = window.Cesium;
    if (!sdk) return;
    const handler = new sdk.ScreenSpaceEventHandler(v.scene.canvas);
    handler.setInputAction((movement) => {
      // 舞台 #stage 用 transform:scale(窗口/1920, 窗口/1080) 适配大屏。
      // Cesium 的 movement.position 来自 clientX - canvas.getBoundingClientRect().left，
      // 是缩放后的屏幕 CSS 像素；而 scene.pick 期望 canvas 内部坐标（clientWidth/clientHeight 空间）。
      // scale=1 时两者相同（本地全屏正常），scale≠1 时须按实际缩放比换算回去，
      // 否则点击位置整体偏移，图标点不中、弹不出企业档案（线上普通窗口的表现）。
      const canvas = v.scene.canvas;
      const rect = canvas.getBoundingClientRect();
      const sx = rect.width ? canvas.clientWidth / rect.width : 1;
      const sy = rect.height ? canvas.clientHeight / rect.height : 1;
      const picked = v.scene.pick(new sdk.Cartesian2(
        movement.position.x * sx,
        movement.position.y * sy,
      ));
      const pickedObj = picked?.id as { id?: string } | undefined;
      const id = pickedObj?.id || '';
      const pick = pickIndex.get(id);
      if (pick) options.onPick?.(pick);
      else if (id) options.onUnregisteredPick?.(id);
    }, sdk.ScreenSpaceEventType.LEFT_CLICK);
    clickHandler = handler;
  }

  function removeSelection() {
    const v = viewer.value;
    if (v && !v.isDestroyed()) selectionEntities.forEach(e => v.entities.remove(e));
    selectionEntities = [];
    selectionGroups = null;
  }

  function trackSelection(e: MapEntity, groups: string[]) {
    selectionEntities.push(e);
    selectionGroups = groups;
  }

  /** 点类选中态：teal 光晕（繁育主体 / 加工企业 / 养殖户） */
  function setSelectionPoint(lon: number, lat: number, size = 60, groups: string[] = []) {
    const v = viewer.value;
    const sdk = window.Cesium;
    removeSelection();
    if (!v || v.isDestroyed() || !sdk || !Number.isFinite(lon) || !Number.isFinite(lat)) {
      v?.scene.requestRender();
      return;
    }
    const e = v.entities.add({
      id: 'pick-ring:' + lon.toFixed(5) + ',' + lat.toFixed(5),
      position: sdk.Cartesian3.fromDegrees(lon, lat, 1),
      billboard: {
        image: PIN_SELECT_RING,
        width: size,
        height: size,
        heightReference: sdk.HeightReference.NONE,
        verticalOrigin: sdk.VerticalOrigin.CENTER,
        horizontalOrigin: sdk.HorizontalOrigin.CENTER,
        disableDepthTestDistance: 0,
      },
    }) as MapEntity;
    trackSelection(e, groups);
    applyVisibility();
  }

  /** 繁育主体选中：按需求不再绘制点位光晕圈，仅清除其它选中态；右侧面板联动由 MapView 负责 */
  function setSelectedSubject(_subject: BreedingSubject | null) {
    removeSelection();
    viewer.value?.scene.requestRender();
  }

  /** 正在按 memberId 拉取塘口清单 / 会员详情的户，避免重复请求 */
  const pondLoading = new WeakMap<FarmerRecord, Promise<void>>();
  const profileLoading = new WeakSet<FarmerRecord>();

  /**
   * 点击养殖户时按 /member-applies/{id} 补证件照、现场照片、更新时间与所属乡镇；
   * 网箱数量直接取详情 number，不再按姓名反查申请 id。
   */
  async function loadFarmerProfile(farmer: FarmerRecord) {
    if (!HS_API_ENABLED || !farmer.memberId || farmer.profileLoaded || profileLoading.has(farmer)) return;
    profileLoading.add(farmer);
    try {
      const member = await getMemberApply(farmer.memberId);
      farmer.certPhoto = memberPhotoList(member.certPic)[0];
      farmer.photos = memberPhotoList(member.pics);
      if (member.updateTime) farmer.updatedAt = member.updateTime.slice(0, 10);
      if (member.district) farmer.town = member.district;
      const cage = applyCageOf(member);
      if (cage !== null) farmer.cage = cage;
      farmer.profileLoaded = true;
    } catch {
      // 详情失败时保留地图点已有字段与缺省头像
    } finally {
      profileLoading.delete(farmer);
    }
  }

  /**
   * 点击养殖户时按 /pond-locations?memberId= 拉取全量塘口清单。
   * 该表与「塘口总数」KPI（COUNT(hs_pond_location)）同口径，且 id 与地图塘口实体 HS-PL-* 可直接对应。
   */
  function loadFarmerPonds(farmer: FarmerRecord): Promise<void> {
    if (!HS_API_ENABLED || !farmer.memberId || farmer.pondsLoaded) return Promise.resolve();
    const pending = pondLoading.get(farmer);
    if (pending) return pending;
    const request = fetchFarmerPonds(farmer, farmer.memberId);
    pondLoading.set(farmer, request);
    return request;
  }

  async function fetchFarmerPonds(farmer: FarmerRecord, memberId: number) {
    farmer.pondsState = 'loading';
    farmer.pondsError = undefined;
    try {
      // 地图会员 id 即 hs_member_apply.id，可直接作为 pond-locations 的 memberId
      const { total, list: rows } = await getPondLocationsByMember(memberId);
      const located = new Map((farmer.ponds || []).map(pond => [pond.id, pond]));
      // 分页清单缺少面时，复用同一批次地图接口已有的几何。
      const mapRows = rows.some(pond => !pond.geometry) && pondLocationsCache
        ? new Map((await pondLocationsCache).filter(pond => pond.memberId === memberId).map(pond => [pond.id, pond]))
        : undefined;
      farmer.ponds = rows.map(pond => {
        const id = `HS-PL-${pond.id}`;
        const loc = located.get(id);
        const rowLon = (pond.longitude || '').trim() ? Number(pond.longitude) : NaN;
        const rowLat = (pond.latitude || '').trim() ? Number(pond.latitude) : NaN;
        const polygons = pondPolygonsOf(pond.geometry);
        return {
          id,
          no: (pond.number || '').trim(),
          location: (pond.orientation || '').trim(),
          district: (pond.district || '').trim(),
          lon: loc?.lon ?? (Number.isFinite(rowLon) ? rowLon : undefined),
          lat: loc?.lat ?? (Number.isFinite(rowLat) ? rowLat : undefined),
          polygons: polygons.length ? polygons : loc?.polygons ?? pondPolygonsOf(mapRows?.get(pond.id)?.geometry),
          updatedAt: (pond.updateTime || pond.createTime || '').trim() || undefined,
        };
      });
      // 总数以清单接口的 total 为准，与地图塘口图层保持同一口径
      farmer.pond = total;
      farmer.pondsLoaded = true;
      farmer.pondsState = 'ready';
    } catch (error) {
      farmer.pondsState = 'error';
      farmer.pondsError = error instanceof Error ? error.message : '网络异常';
    } finally {
      pondLoading.delete(farmer);
    }
  }

  /** 塘口面选中态（批次二）：深蓝覆盖面 + 深蓝菱形点 */
  function selectPond(pond: PondRecord | null) {
    const v = viewer.value;
    const sdk = window.Cesium;
    removeSelection();
    if (!v || v.isDestroyed() || !sdk || !pond || pond.ring.length < 3) {
      v?.scene.requestRender();
      return;
    }
    const teal = theme.mode === 'dark' ? '#3FE3D2' : '#00A399';
    const coords = pond.ring.flat();
    const fill = v.entities.add({
      id: `pond-sel:${pond.id}`,
      polygon: {
        hierarchy: new sdk.PolygonHierarchy(sdk.Cartesian3.fromDegreesArray(coords)),
        material: sdk.Color.fromCssColorString(teal).withAlpha(0.3),
        outline: false,
        height: 0,
      },
    }) as MapEntity;
    const line = v.entities.add({
      id: `pond-sel-line:${pond.id}`,
      polyline: {
        positions: sdk.Cartesian3.fromDegreesArray(coords),
        width: 2.6,
        material: sdk.Color.fromCssColorString('#0A4F8A'),
        clampToGround: false,
        zIndex: 4,
      },
    }) as MapEntity;
    selectionEntities.push(fill, line);
    // 点击塘口反查养殖户：只画归属连线，不再绘制选中圆圈
    const owner = pond.ownerFarmer;
    if (owner && Number.isFinite(owner.lon) && Number.isFinite(owner.lat)) {
      const ownerLink = v.entities.add({
        id: `pond-owner-link:${pond.id}`,
        polyline: {
          positions: sdk.Cartesian3.fromDegreesArray([owner.lon, owner.lat, pond.lon, pond.lat]),
          width: 1.4,
          material: sdk.Color.fromCssColorString(teal).withAlpha(0.55),
          clampToGround: false,
          zIndex: 5,
        },
      }) as MapEntity;
      selectionEntities.push(ownerLink);
    }
    selectionGroups = ['pond'];
    applyVisibility();
  }

  function clearSelection() {
    removeSelection();
    viewer.value?.scene.requestRender();
  }

  /** 环节切换：登记待 fit 的图层组，等异步渲染完成后统一取点计算视野 */
  function requestFit(groups: string[]) {
    pendingFitGroups = groups.length ? groups : null;
  }

  /** 按实体分组拟合视野：种子 11 点 / 加工 5 家，保持 -60° 倾角 */
  function fitToGroups(groups: string[]) {
    const v = viewer.value;
    const sdk = window.Cesium;
    if (!v || v.isDestroyed() || !sdk) return;
    const seen = new Set<string>();
    const points: Array<{ lon: number; lat: number }> = [];
    added.forEach(({ groups: itemGroups, lon, lat }) => {
      if (!itemGroups.some(g => groups.includes(g))) return;
      if (lon === undefined || lat === undefined) return;
      if (!Number.isFinite(lon) || !Number.isFinite(lat)) return;
      const key = `${lon.toFixed(3)},${lat.toFixed(3)}`;
      if (seen.has(key)) return;
      seen.add(key);
      points.push({ lon, lat });
    });
    if (!points.length) return;

    const lons = points.map(p => p.lon);
    const lats = points.map(p => p.lat);
    const minLon = Math.min(...lons);
    const maxLon = Math.max(...lons);
    const minLat = Math.min(...lats);
    const maxLat = Math.max(...lats);
    const centerLon = (minLon + maxLon) / 2;
    const centerLat = (minLat + maxLat) / 2;
    const spanLon = (maxLon - minLon) * 111320 * Math.cos(centerLat * Math.PI / 180);
    const spanLat = (maxLat - minLat) * 110540;
    const span = Math.max(spanLon, spanLat);
    // 单点 / 小范围给一个近景高度，大范围按 1.55 倍外扩，避免点位贴边
    const height = Math.min(120000, Math.max(6000, span * 1.55));
    flyToPoint(sdk, v, centerLon, centerLat, height);
  }

  watch(viewer, v => {
    if (!v || v.isDestroyed()) return;
    bindClick(v);
  }, { immediate: true });

  onBeforeUnmount(() => {
    latestRequest += 1;
    stopFarmerPoints?.();
    clickHandler?.destroy();
    clickHandler = undefined;
    removeSelection();
  });

  function clear() {
    stopFarmerPoints?.();
    const v = viewer.value;
    if (!v || v.isDestroyed()) return;
    added.forEach(({ e }) => v.entities.remove(e));
    added = [];
    pickIndex.clear();
    removeSelection();
  }

  /** 按分组开关与当前区划判断单个实体是否应显示 */
  function baseVisible(entry: LayerEntity): boolean {
    const selected = region.selected;
    const hidden = hiddenLayers.value;
    const inRegion = !selected
      || (entry.lon !== undefined && entry.lat !== undefined && divisionContains(selected, entry.lon, entry.lat));
    return inRegion && entry.groups.every(g => !hidden.includes(g));
  }

  /** 图层弹层勾选 + KPI 开关 + 当前区划 → 同步实体显隐 */
  function applyVisibility() {
    added.forEach(entry => { entry.e.show = baseVisible(entry); });
    syncFarmerVisibility?.();
    if (selectionGroups) {
      const hidden = hiddenLayers.value;
      const visible = selectionGroups.every(g => !hidden.includes(g));
      selectionEntities.forEach(e => { e.show = visible; });
    }
    viewer.value?.scene.requestRender();
  }

  /** 按设计稿添加水滴点位 + 短名标签 */
  function addPin(sdk: CesiumSdk, o: {
    id: string;
    name: string;
    lon: number;
    lat: number;
    image: string;
    preset: LabelPreset;
    text: string;
    groups: string[];
    pick?: MapPick;
    iconScale?: number;
    iconWidth?: number;
    iconHeight?: number;
    disableDepthTestDistance?: number;
  }, trackVisibility = true) {
    const v = viewer.value;
    if (!v) return undefined;
    const dark = theme.mode === 'dark';
    const bgSpec = dark && o.preset.bgDark ? o.preset.bgDark : o.preset.bg;
    const textColor = sdk.Color.fromCssColorString(o.preset.textColor || '#FFFFFF');
    const scale = o.iconScale ?? o.preset.scale;
    const width = (o.iconWidth ?? PIN_SIZE.width) * scale;
    const height = (o.iconHeight ?? PIN_SIZE.height) * scale;
    const above = o.preset.offsetY < 0;
    const disableDepthTestDistance = o.disableDepthTestDistance ?? 0;
    const options = {
      id: o.id,
      name: o.name,
      position: sdk.Cartesian3.fromDegrees(o.lon, o.lat, 2),
      billboard: {
        image: o.image,
        width,
        height,
        heightReference: sdk.HeightReference.NONE,
        // verticalOrigin: sdk.VerticalOrigin.BOTTOM,
        disableDepthTestDistance,
      },
      label: {
        text: o.text,
        font: o.preset.font,
        style: sdk.LabelStyle.FILL_AND_OUTLINE,
        fillColor: textColor,
        outlineColor: textColor,
        outlineWidth: 0,
        showBackground: true,
        backgroundColor: sdk.Color.fromCssColorString(bgSpec.color).withAlpha(bgSpec.alpha),
        backgroundPadding: new sdk.Cartesian2(o.preset.paddingX, o.preset.paddingY),
        horizontalOrigin: sdk.HorizontalOrigin.CENTER,
        verticalOrigin: above ? sdk.VerticalOrigin.BOTTOM : sdk.VerticalOrigin.TOP,
        pixelOffset: new sdk.Cartesian2(0, o.preset.offsetY),
        heightReference: sdk.HeightReference.NONE,
        disableDepthTestDistance,
      },
    };
    const entity = v.entities.add(options) as MapEntity;
    if (trackVisibility) added.push({ e: entity, groups: o.groups, lon: o.lon, lat: o.lat });
    if (o.pick) register(o.id, o.pick);
    return entity;
  }

  /** 只为无遮挡区域内的养殖户维护实体，进出视野时增减差异点位。 */
  function bindFarmerPoints(v: MapViewer, sdk: CesiumSdk, farmers: FarmerRecord[], unqualified: Map<string, UnqualifiedMeta>) {
    const groups = ['farmer', 'subject'];
    const pins = new Map<string, { entity: MapEntity; flagged: boolean }>();

    function remove(id: string, entity: MapEntity) {
      if (!v.isDestroyed()) v.entities.remove(entity);
      pickIndex.delete(id);
      pins.delete(id);
    }

    function update(rows: FarmerRecord[]) {
      if (v.isDestroyed() || v !== viewer.value) return;
      const flaggedPhones = pickFlaggedPhones(rows, unqualified);
      const next = new Map(rows.map(farmer => [`farmer-hs:${farmer.memberId}`, farmer]));
      let changed = false;
      for (const [id, pin] of pins) {
        if (next.has(id)) continue;
        remove(id, pin.entity);
        changed = true;
      }
      for (const [id, farmer] of next) {
        const flagged = flaggedPhones.has(normalizePhone(farmer.tel));
        const pin = pins.get(id);
        if (pin?.flagged === flagged) continue;
        if (pin) remove(id, pin.entity);
        const entity = addPin(sdk, {
          id, name: farmer.name, lon: farmer.lon, lat: farmer.lat,
          image: flagged ? PIN_FARMER_UNQUALIFIED : PIN_FARMER_SQUARE,
          iconWidth: PIN_SIZE_SMALL.width,
          iconHeight: PIN_SIZE_SMALL.height,
          preset: LABELS.farmer,
          text: '',
          groups,
          pick: { type: 'farmer', farmer },
        }, false);
        if (entity) pins.set(id, { entity, flagged });
        changed = true;
      }
      if (changed) v.scene.requestRender();
    }

    // 养殖户散点以屏幕投影为准，独立于通用业务图层的区划过滤。
    const enabled = () => (options.farmerPointsEnabled?.value ?? true)
      && groups.every(group => !hiddenLayers.value.includes(group));
    const { refresh, stop } = watchVisibleFarmerPoints(v, sdk, farmers, enabled, update);
    syncFarmerVisibility = refresh;
    stopFarmerPoints = () => {
      stop();
      for (const [id, pin] of pins) remove(id, pin.entity);
      syncFarmerVisibility = undefined;
      stopFarmerPoints = undefined;
    };
  }

  async function render() {
    const v = viewer.value;
    const sdk = window.Cesium;
    if (!v || v.isDestroyed() || !sdk) return;

    // 首页总览：只保留行政区区划，任何业务点位 / 连线 / 塘口面都不绘制
    if (options.enabled && !options.enabled.value) {
      latestRequest += 1;
      clear();
      v.scene.requestRender();
      return;
    }

    const requestId = ++latestRequest;
    const chainKey = activeChain.value;
    if (chainKey !== 'farm') stopFarmerPoints?.();

    // 真实接口打点：farm 环节且 useHsApi=true 时取数，失败返回空数组 → 塘口不再上演示数据
    const needMembers = chainKey === 'farm';
    const EMPTY_HS_POINTS: [MemberApplyMapPoint[], HsPondLocation[]] = [[], []];
    const hsMapPoints: Promise<[MemberApplyMapPoint[], HsPondLocation[]]> =
      (needMembers && HS_API_ENABLED)
        ? Promise.all([cachedMemberPoints(), cachedPondLocations()])
        : Promise.resolve(EMPTY_HS_POINTS);

    // 水质监测点：四条有效坐标 + pointColor 决定监测图标颜色，失败不影响其它图层
    const waterPromise = chainKey === 'farm' && env.iotWaterQuality.enabled
      ? getWaterQualityMapDevices().catch(() => [])
      : Promise.resolve([]);

    // 尾水监测点：12 个村站来自点位 GeoJSON，颜色由 IoT 最新值的四项阈值判定
    const tailWaterPromise = chainKey === 'farm'
      ? getTailWaterMapPoints().catch(() => [])
      : Promise.resolve([]);

    const [seedSubjects, procData, hsPoints, unqualified, waterDevices, tailWaterPoints] = await Promise.all([
      chainKey === 'seed' ? getSeedChain().then(d => d.subjects).catch(() => []) : Promise.resolve([]),
      chainKey === 'proc' ? getProcessChain().catch(() => null) : Promise.resolve(null),
      hsMapPoints,
      needMembers ? loadUnqualifiedIndex() : Promise.resolve(new Map<string, UnqualifiedMeta>()),
      waterPromise,
      tailWaterPromise,
    ]);

    const [hsMembers, hsPonds] = hsPoints;

    // 请求过期或视图已销毁则丢弃
    if (requestId !== latestRequest || v.isDestroyed()) return;
    clear();

    // 种苗繁育：11 家繁育主体（供）
    if (chainKey === 'seed') {
      for (const [i, s] of seedSubjects.entries()) {
        if (!Number.isFinite(s.lon) || !Number.isFinite(s.lat)) continue;
        addPin(sdk, {
          id: `seed-subject:${s.id || i}`,
          name: s.name,
          lon: s.lon,
          lat: s.lat,
          image: PIN_ENTERPRISE,
          iconWidth: PIN_ENTERPRISE_SIZE.width,
          iconHeight: PIN_ENTERPRISE_SIZE.height,
          preset: LABELS.seed,
          text: s.short || s.name,
          groups: ['seed'],
          pick: { type: 'seed', subject: s },
        });
      }
    }

    // 健康养殖：养殖户（户）
    if (chainKey === 'farm') {
      // 真实会员先转户档，塘口随后按 member_id 挂到对应养殖户
      const farmerRecords = hsMembers
        .map(farmerFromHsPoint)
        .filter((farmer): farmer is FarmerRecord => !!farmer);
      const farmerByMemberId = new Map<number, FarmerRecord>();
      for (const farmer of farmerRecords) {
        if (farmer.memberId !== undefined) farmerByMemberId.set(farmer.memberId, farmer);
      }

      // 塘口位置：hs_pond_location 全量打点，坐标为空 / 非法的塘口不上图
      const pondFill = theme.mode === 'dark' ? '#3FE3D2' : '#00A399';
      const pondFeatures: PondRecord[] = [];
      for (const hp of hsPonds) {
        const owner = hp.memberId ? farmerByMemberId.get(hp.memberId) : undefined;
        const record = pondFromLocation(hp, owner);
        if (record) pondFeatures.push(record);
      }
      // member_id 反向挂接：养殖户名下塘口清单（仅真实接口塘口；无坐标会员自然不在关联中）
      const pondsByMember = new Map<number, PondRecord[]>();
      for (const record of pondFeatures) {
        if (record.memberId === undefined) continue;
        const list = pondsByMember.get(record.memberId) || [];
        list.push(record);
        pondsByMember.set(record.memberId, list);
      }
      for (const farmer of farmerRecords) {
        // 已按 memberId 拉过全量清单的户，不被图上点这一子集覆盖
        if (farmer.pondsLoaded) continue;
        const list = farmer.memberId !== undefined ? pondsByMember.get(farmer.memberId) || [] : [];
        farmer.ponds = list.map(pond => ({
          id: pond.id,
          no: pond.no,
          location: pond.addr,
          district: pond.town,
          lon: pond.lon,
          lat: pond.lat,
          polygons: pond.polygons,
        }));
        if (!farmer.pond && list.length) farmer.pond = list.length;
      }

      bindFarmerPoints(v, sdk, farmerRecords, unqualified);

      for (const pond of pondFeatures) {
        if (!Number.isFinite(pond.lon) || !Number.isFinite(pond.lat)) continue;
        const coords = pond.ring.flat();
        const pick: MapPick = { type: 'pond', pond };
        const face = v.entities.add({
          id: `pond:${pond.id}`,
          name: `塘口 ${pond.no}`,
          polygon: {
            hierarchy: new sdk.PolygonHierarchy(sdk.Cartesian3.fromDegreesArray(coords)),
            material: sdk.Color.fromCssColorString(pondFill).withAlpha(0.34),
            outline: false,
            height: 0,
          },
        }) as MapEntity;
        added.push({ e: face, groups: ['pond'], lon: pond.lon, lat: pond.lat });
        register(`pond:${pond.id}`, pick);
        const edge = v.entities.add({
          id: `pond-line:${pond.id}`,
          polyline: {
            positions: sdk.Cartesian3.fromDegreesArray(coords),
            width: 1.4,
            material: sdk.Color.fromCssColorString('#FFFFFF').withAlpha(0.9),
            clampToGround: false,
            zIndex: 4,
          },
        }) as MapEntity;
        added.push({ e: edge, groups: ['pond'], lon: pond.lon, lat: pond.lat });
        register(`pond-line:${pond.id}`, pick);
      }

      // 水质监测点：接口 longitude / latitude 有效才落图；pointColor → 红 / 黄 / 绿 / 灰 PNG 图标
      for (const device of waterDevices) {
        if (device.longitude === null || device.latitude === null) continue;
        const id = `water-quality:${device.key}`;
        const entity = v.entities.add({
          id,
          name: `水质监测点 ${device.id}`,
          position: sdk.Cartesian3.fromDegrees(device.longitude, device.latitude, 4),
          billboard: {
            image: waterQualityPin(device.pointColor),
            width: PIN_MONITOR_SIZE.width,
            height: PIN_MONITOR_SIZE.height,
            heightReference: sdk.HeightReference.NONE,
            verticalOrigin: sdk.VerticalOrigin.CENTER,
            horizontalOrigin: sdk.HorizontalOrigin.CENTER,
            disableDepthTestDistance: 0,
          },
        }) as MapEntity;
        added.push({ e: entity, groups: ['waterQuality'], lon: device.longitude, lat: device.latitude });
        register(id, { type: 'waterQuality', device });
      }

      // 尾水监测点：圆形监测图标；红=任一指标超限
      for (const point of tailWaterPoints) {
        const id = `tailwater:${point.deviceId}`;
        const entity = v.entities.add({
          id,
          name: `尾水监测点 ${point.name}`,
          position: sdk.Cartesian3.fromDegrees(point.lon, point.lat, 5),
          billboard: {
            image: tailWaterPin(point.pointColor),
            width: PIN_TW_SIZE.width,
            height: PIN_TW_SIZE.height,
            heightReference: sdk.HeightReference.NONE,
            verticalOrigin: sdk.VerticalOrigin.CENTER,
            horizontalOrigin: sdk.HorizontalOrigin.CENTER,
            disableDepthTestDistance: 0,
          },
        }) as MapEntity;
        added.push({ e: entity, groups: ['tailwater'], lon: point.lon, lat: point.lat });
        register(id, { type: 'tailwater', point });
      }
    }

    // 精深加工：5 家加工企业（加）
    if (chainKey === 'proc') {
      for (const [i, c] of (procData?.companies || []).entries()) {
        if (!Number.isFinite(c.lon) || !Number.isFinite(c.lat)) continue;
        addPin(sdk, {
          id: `proc:${c.id || i}`,
          name: c.name,
          lon: c.lon,
          lat: c.lat,
          image: PIN_PROC,
          iconWidth: PIN_PROC_SIZE.width,
          iconHeight: PIN_PROC_SIZE.height,
          // 倾斜视角下，企业图标和名称优先于社区边界线绘制。
          disableDepthTestDistance: Number.POSITIVE_INFINITY,
          preset: LABELS.seed,
          text: c.short || c.name,
          groups: ['factory'],
          pick: { type: 'proc', company: c, index: i },
        });
      }
    }

    applyVisibility();
    if (pendingFitGroups) {
      const groups = pendingFitGroups;
      pendingFitGroups = null;
      fitToGroups(groups);
    }
    v.scene.requestRender();
  }

  watch([
    viewer,
    activeChain,
    () => options.enabled?.value ?? true,
  ], () => {
    if (viewer.value) void render();
  }, { immediate: true });

  // 主题切换时重绘，保证点位短名标签底色符合设计稿（深/浅两套）
  watch(() => theme.mode, () => {
    if (viewer.value) void render();
  });

  watch(hiddenLayers, applyVisibility, { deep: true });
  watch(() => region.selected, applyVisibility);
  watch(() => options.farmerPointsEnabled?.value, () => syncFarmerVisibility?.());

  return {
    render,
    clear,
    requestFit,
    setSelectedSubject,
    setSelectionPoint,
    loadFarmerProfile,
    loadFarmerPonds,
    selectPond,
    clearSelection,
  };
}
