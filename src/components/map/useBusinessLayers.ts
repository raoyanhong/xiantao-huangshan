import { onBeforeUnmount, ref, watch, type Ref } from 'vue';
import type { ChainKey } from '@/stores/chain';
import { useRegionStore } from '@/stores/region';
import { useThemeStore } from '@/stores/theme';
import { env } from '@/config/env';
import { getSeedChain } from '@/api/modules/seed-chain';
import type { BreedingSubject } from '@/modules/seed-chain/types';
import { getProcessChain } from '@/api/modules/process-chain';
import {
  HS_API_ENABLED,
  getMemberApply,
  getMemberApplyMapPoints,
  getPondLocations,
  getPondLocationsByMember,
  type HsMemberApply,
  type HsPondLocation,
  type MemberApplyMapPoint,
} from '@/api/hs-api';
import type {
  FarmerRecord,
  PondRecord,
} from '@/modules/farm-chain/types';
import { farmerRecordOf } from '@/modules/farm-chain/farmerRecords';
import { memberPhotoList } from '@/modules/farm-chain/memberPhotos';
import {
  PIN_SIZE,
  LABELS,
  PIN_ENTERPRISE,
  PIN_ENTERPRISE_SIZE,
  PIN_SELECT_RING,
  PIN_PROC,
  PIN_FARMER_SQUARE,
  PIN_FARMER_UNQUALIFIED,
  PIN_SIZE_SMALL,
  PIN_MONITOR_SIZE,
  pondMarker,
  waterQualityPin,
  tailWaterPin,
  PIN_TW_SIZE,
  type LabelPreset,
} from './designMarkers';
import { getWaterQualityMapDevices } from '@/api/modules/iot-water-quality';
import { getTailWaterMapPoints } from '@/api/tailwater-map';
import { divisionContains } from './administrativeDivisions';
import { flyToPoint } from './cameraView';
import type { MapPick } from './businessTypes';

/** 业务实体仅使用 show 控制显隐 */
type MapEntity = { show: boolean };

/**
 * 真实会员分类中属于养殖主体的分类。
 * hs_member 实际分类仅：网箱养殖 / 稻鳝共作 / 批发商 / 批发市场 / 商场超市 / 冷链物流 / 银行 / 党政机关 / 其他，
 * 地图「养殖户」只取前两类，避免把商户、银行、机关画成养殖户。
 */
const FARM_MEMBER_CATEGORIES = ['网箱养殖', '稻鳝共作'];

/* 会员照片地址解析已抽到 @/modules/farm-chain/memberPhotos.ts，
   地图户档与列表详情共用同一口径（见文件顶部 import）。 */

interface PoiFeature {
  geometry: { type: string; coordinates: number[] | number[][] | number[][][] };
  properties: { kind?: string; name?: string; type?: string; status?: unknown; [k: string]: unknown };
}
interface FeatureCollection {
  features: PoiFeature[];
}

/** 运行时加载 GeoJSON（放 public/data，避免 Vite 对 .geojson 的模块解析问题） */
const cache = new Map<string, Promise<FeatureCollection>>();

function loadGeo(file: string): Promise<FeatureCollection> {
  let p = cache.get(file);
  if (!p) {
    p = fetch(`${env.baseUrl}data/${file}`)
      .then(r => (r.ok ? r.json() : { features: [] }))
      .catch(() => ({ features: [] }));
    cache.set(file, p);
  }
  return p;
}

/** 真实会员分类是否属于养殖主体（分类缺失时不丢弃） */
function isFarmMember(p: MemberApplyMapPoint): boolean {
  const category = (p.categoryName || '').trim();
  return !category || FARM_MEMBER_CATEGORIES.includes(category);
}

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

function loadUnqualifiedIndex(): Promise<Map<string, UnqualifiedMeta>> {
  if (!unqualifiedIndex) {
    unqualifiedIndex = fetch(`${env.baseUrl}mock/pond-unqualified.json`)
      .then(r => (r.ok ? r.json() : { records: [] }))
      .then((data: { records?: Array<{ phone?: unknown; latestDateKey?: unknown; recordCount?: unknown }> }) => {
        const index = new Map<string, UnqualifiedMeta>();
        for (const row of data.records || []) {
          const phone = normalizePhone(row.phone);
          if (!phone) continue;
          index.set(phone, {
            latest: Number(row.latestDateKey) || 0,
            count: Number(row.recordCount) || 0,
          });
        }
        return index;
      })
      .catch(() => new Map<string, UnqualifiedMeta>());
  }
  return unqualifiedIndex;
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
 * 坐标为空、非数字、越界或 (0,0) 一律丢弃，不上图；
 * ring 用点周围小方块兜底，保证选中态可高亮。
 */
function pondFromLocation(p: HsPondLocation, owner?: FarmerRecord): PondRecord | null {
  const lonText = (p.longitude || '').trim();
  const latText = (p.latitude || '').trim();
  if (!lonText || !latText) return null;
  const lon = Number(lonText);
  const lat = Number(latText);
  if (!Number.isFinite(lon) || !Number.isFinite(lat)) return null;
  if (lon < -180 || lon > 180 || lat < -90 || lat > 90) return null;
  if (lon === 0 && lat === 0) return null;
  const d = 0.0003;
  const fallbackRing: number[][] = [
    [lon - d, lat - d], [lon + d, lat - d], [lon + d, lat + d], [lon - d, lat + d], [lon - d, lat - d],
  ];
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
    ring: fallbackRing,
    memberId: p.memberId || undefined,
    ownerFarmer: owner,
    source: 'xthsyzt:pond-locations',
  };
}

/** 塘口位置全量：分页接口每页 200 / 最多 50 页，确保不是只取第一页 */
async function fetchAllPondLocations(): Promise<HsPondLocation[]> {
  const pageSize = 200;
  const all: HsPondLocation[] = [];
  for (let page = 1; page <= 50; page += 1) {
    const res = await getPondLocations({ page, pageSize, hasLocation: true });
    const list = res.list || [];
    all.push(...list);
    if (!list.length || all.length >= (Number(res.total) || 0)) break;
  }
  return all;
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
  /** 是否位于养殖户聚合数据源 */
  clustered?: boolean;
}

export interface FarmerClusterBadge {
  key: string;
  count: number;
  diameter: number;
  x: number;
  y: number;
}

interface PendingCluster {
  key: string;
  count: number;
  diameter: number;
  position: { x: number; y: number; z: number };
}

export interface BusinessLayerOptions {
  onPick?: (pick: MapPick) => void;
  onUnregisteredPick?: (id: string) => void;
  /** 是否绘制业务图层；false 时只保留底图与区划（首页总览用） */
  enabled?: Ref<boolean>;
}

export function useBusinessLayers(
  viewer: Ref<MapViewer | undefined>,
  activeChain: Ref<ChainKey>,
  hiddenLayers: Ref<string[]>,
  options: BusinessLayerOptions = {},
) {
  let added: LayerEntity[] = [];
  let latestRequest = 0;
  let clickHandler: MapScreenSpaceEventHandler | undefined;
  /** 养殖户专用数据源：开启 EntityCluster，缩放时由 Cesium 自动聚合并拆分 */
  let farmerSource: MapCustomDataSource | undefined;
  const farmerClusterBadges = ref<FarmerClusterBadge[]>([]);
  const farmerClustersVisible = ref(false);
  let currentClusters: PendingCluster[] = [];
  let pendingClusters: PendingCluster[] = [];
  let clusterFlushScheduled = false;

  /** 聚合位置投影到地图覆盖层；Cesium 只计算聚合，气泡由 HTML 绘制 */
  function projectClusterBadges() {
    const v = viewer.value;
    const sdk = window.Cesium;
    if (!v || v.isDestroyed() || !sdk || !farmerSource?.show) {
      farmerClusterBadges.value = [];
      return;
    }
    const unique = new Map(currentClusters.map(item => [item.key, item]));
    const badges: FarmerClusterBadge[] = [];
    for (const item of unique.values()) {
      const point = sdk.SceneTransforms.worldToWindowCoordinates(v.scene, item.position);
      if (!point || !Number.isFinite(point.x) || !Number.isFinite(point.y)) continue;
      badges.push({ key: item.key, count: item.count, diameter: item.diameter, x: point.x, y: point.y });
    }
    farmerClusterBadges.value = badges;
  }

  function flushClusterBadges() {
    clusterFlushScheduled = false;
    currentClusters = pendingClusters;
    pendingClusters = [];
    projectClusterBadges();
  }

  /** 懒创建养殖户聚合数据源；只作用于健康养殖的养殖户图层 */
  function ensureFarmerSource(): MapCustomDataSource | undefined {
    const v = viewer.value;
    const sdk = window.Cesium;
    if (!v || v.isDestroyed() || !sdk) return undefined;
    if (farmerSource) return farmerSource;
    const source = new sdk.CustomDataSource('farmer-points');
    const cluster = new sdk.EntityCluster({
      enabled: true,
      pixelRange: 80,
      minimumClusterSize: 2,
      clusterBillboards: true,
      clusterLabels: false,
    });
    cluster.clusterEvent.addEventListener((entities, item) => {
      const count = entities.length;
      const diameter = Math.min(64, 28 + Math.log10(Math.max(1, count)) * 18);
      // 原生 billboard/label 在当前定制 Cesium 下会互相遮挡且贴图可能不渲染，统一关闭
      if (item.billboard) item.billboard.show = false;
      if (item.label) item.label.show = false;
      if (item.point) item.point.show = false;
      const position = (item.point?.position ?? item.billboard?.position) as { x: number; y: number; z: number } | undefined;
      if (!position) return;
      pendingClusters.push({
        key: `${count}:${position.x.toFixed(1)}:${position.y.toFixed(1)}:${position.z.toFixed(1)}`,
        count,
        diameter,
        position,
      });
      if (!clusterFlushScheduled) {
        clusterFlushScheduled = true;
        void Promise.resolve().then(flushClusterBadges);
      }
    });
    source.clustering = cluster;
    source.show = true;
    v.dataSources.add(source);
    farmerSource = source;
    return source;
  }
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
  const pondLoading = new WeakSet<FarmerRecord>();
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
  async function loadFarmerPonds(farmer: FarmerRecord) {
    if (!HS_API_ENABLED || !farmer.memberId || farmer.source !== 'xthsyzt:member-applies/map') return;
    if (farmer.pondsLoaded || farmer.pondsState === 'loading' || pondLoading.has(farmer)) return;
    pondLoading.add(farmer);
    farmer.pondsState = 'loading';
    farmer.pondsError = undefined;
    try {
      // 地图会员 id 即 hs_member_apply.id，可直接作为 pond-locations 的 memberId
      const { total, list: rows } = await getPondLocationsByMember(farmer.memberId);
      const located = new Map((farmer.ponds || []).map(pond => [pond.id, pond]));
      farmer.ponds = rows.map(pond => {
        const id = `HS-PL-${pond.id}`;
        const loc = located.get(id);
        const rowLon = (pond.longitude || '').trim() ? Number(pond.longitude) : NaN;
        const rowLat = (pond.latitude || '').trim() ? Number(pond.latitude) : NaN;
        return {
          id,
          no: (pond.number || '').trim(),
          location: (pond.orientation || '').trim(),
          district: (pond.district || '').trim(),
          lon: loc?.lon ?? (Number.isFinite(rowLon) ? rowLon : undefined),
          lat: loc?.lat ?? (Number.isFinite(rowLat) ? rowLat : undefined),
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

  /**
   * 养殖户选中态：户点位光晕 + 名下塘口高亮环 + 归属连线。
   * 塘口图层默认关闭，因此高亮随养殖户图层显示，保证点击养殖户就能看出塘口归属。
   */
  function selectFarmer(farmer: FarmerRecord | null) {
    const v = viewer.value;
    const sdk = window.Cesium;
    removeSelection();
    if (!v || v.isDestroyed() || !sdk || !farmer) {
      v?.scene.requestRender();
      return;
    }
    const teal = theme.mode === 'dark' ? '#3FE3D2' : '#00A399';
    const ring = v.entities.add({
      id: `farmer-sel:${farmer.id}`,
      position: sdk.Cartesian3.fromDegrees(farmer.lon, farmer.lat, 1),
      billboard: {
        image: PIN_SELECT_RING,
        width: 60,
        height: 60,
        heightReference: sdk.HeightReference.NONE,
        verticalOrigin: sdk.VerticalOrigin.CENTER,
        horizontalOrigin: sdk.HorizontalOrigin.CENTER,
        disableDepthTestDistance: 0,
      },
    }) as MapEntity;
    selectionEntities.push(ring);

    const linkMaterial = sdk.Color.fromCssColorString(teal).withAlpha(0.55);
    for (const pond of farmer.ponds || []) {
      const pLon = pond.lon;
      const pLat = pond.lat;
      if (pLon === undefined || pLat === undefined) continue;
      if (!Number.isFinite(pLon) || !Number.isFinite(pLat)) continue;
      const link = v.entities.add({
        id: `farmer-pond-link:${farmer.id}:${pond.id}`,
        polyline: {
          positions: sdk.Cartesian3.fromDegreesArray([farmer.lon, farmer.lat, pLon, pLat]),
          width: 1.4,
          material: linkMaterial,
          clampToGround: false,
          zIndex: 5,
        },
      }) as MapEntity;
      const pondRing = v.entities.add({
        id: `farmer-pond-sel:${farmer.id}:${pond.id}`,
        position: sdk.Cartesian3.fromDegrees(pLon, pLat, 3),
        billboard: {
          image: PIN_SELECT_RING,
          width: 33,
          height: 33,
          heightReference: sdk.HeightReference.NONE,
          verticalOrigin: sdk.VerticalOrigin.CENTER,
          horizontalOrigin: sdk.HorizontalOrigin.CENTER,
          disableDepthTestDistance: 0,
        },
      }) as MapEntity;
      selectionEntities.push(link, pondRing);
    }
    // 选中态不受图层开关影响：从塘口反查养殖户时，即使养殖户/塘口图层关闭也能看到归属关系
    selectionGroups = [];
    applyVisibility();
  }

  /** 塘口面选中态（批次二）：深蓝覆盖面 + 深蓝菱形点 */
  function selectPond(pond: PondRecord | null, alwaysVisible = false) {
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
    const marker = v.entities.add({
      id: `pond-sel-pin:${pond.id}`,
      position: sdk.Cartesian3.fromDegrees(pond.lon, pond.lat, 3),
      billboard: {
        image: pondMarker('#0A4F8A', 5.8),
        width: 18,
        height: 18,
        heightReference: sdk.HeightReference.NONE,
        verticalOrigin: sdk.VerticalOrigin.CENTER,
        horizontalOrigin: sdk.HorizontalOrigin.CENTER,
        disableDepthTestDistance: 0,
      },
    }) as MapEntity;
    selectionEntities.push(fill, line, marker);
    // 点击塘口反查养殖户：高亮所属养殖户点位并画一条归属连线
    const owner = pond.ownerFarmer;
    if (owner && Number.isFinite(owner.lon) && Number.isFinite(owner.lat)) {
      const ownerRing = v.entities.add({
        id: `pond-owner-sel:${pond.id}`,
        position: sdk.Cartesian3.fromDegrees(owner.lon, owner.lat, 4),
        billboard: {
          image: PIN_SELECT_RING,
          width: 51,
          height: 51,
          heightReference: sdk.HeightReference.NONE,
          verticalOrigin: sdk.VerticalOrigin.CENTER,
          horizontalOrigin: sdk.HorizontalOrigin.CENTER,
          disableDepthTestDistance: 0,
        },
      }) as MapEntity;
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
      selectionEntities.push(ownerRing, ownerLink);
    }
    // 从抽屉清单定位时强制可见，避免塘口图层关闭导致高亮被隐藏
    selectionGroups = alwaysVisible ? [] : ['pond'];
    applyVisibility();
  }

  /** 按塘口 id 取地图上已注册的塘口档案，用于清单点击定位高亮 */
  function selectPondById(id: string): boolean {
    const pick =
      pickIndex.get(`pond:${id}`) ||
      pickIndex.get(`pond-line:${id}`) ||
      pickIndex.get(`pond-dot:${id}`);
    if (!pick || pick.type !== 'pond') return false;
    selectPond(pick.pond, true);
    return true;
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

  watch(viewer, (v, prev) => {
    if (!v || v.isDestroyed()) return;
    if (prev && prev !== v) farmerSource = undefined;
    bindClick(v);
    ensureFarmerSource();
  }, { immediate: true });

  onBeforeUnmount(() => {
    clickHandler?.destroy();
    clickHandler = undefined;
    currentClusters = [];
    pendingClusters = [];
    farmerClusterBadges.value = [];
    removeSelection();
  });

  function clear() {
    const v = viewer.value;
    if (!v || v.isDestroyed()) return;
    added.forEach(({ e, clustered }) => {
      if (clustered && farmerSource) farmerSource.entities.remove(e);
      else v.entities.remove(e);
    });
    added = [];
    pickIndex.clear();
    currentClusters = [];
    pendingClusters = [];
    farmerClusterBadges.value = [];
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
    if (farmerSource) {
      const hidden = hiddenLayers.value;
      farmerSource.show = !hidden.includes('subject') && !hidden.includes('farmer');
      farmerClustersVisible.value = farmerSource.show;
      projectClusterBadges();
    } else {
      farmerClustersVisible.value = false;
      farmerClusterBadges.value = [];
    }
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
    /** 养殖户点位走聚合数据源 */
    clustered?: boolean;
  }) {
    const v = viewer.value;
    if (!v) return undefined;
    const dark = theme.mode === 'dark';
    const bgSpec = dark && o.preset.bgDark ? o.preset.bgDark : o.preset.bg;
    const textColor = sdk.Color.fromCssColorString(o.preset.textColor || '#FFFFFF');
    const scale = o.iconScale ?? o.preset.scale;
    const width = (o.iconWidth ?? PIN_SIZE.width) * scale;
    const height = (o.iconHeight ?? PIN_SIZE.height) * scale;
    const above = o.preset.offsetY < 0;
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
        disableDepthTestDistance: 0,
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
        disableDepthTestDistance: 0,
      },
    };
    const source = o.clustered ? ensureFarmerSource() : undefined;
    if (o.clustered && !source) return undefined;
    const entity = (source
      ? source.entities.add(options as Record<string, unknown>)
      : v.entities.add(options)) as MapEntity;
    added.push({ e: entity, groups: o.groups, lon: o.lon, lat: o.lat, clustered: !!o.clustered });
    if (o.pick) register(o.id, o.pick);
    return added[added.length - 1];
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

    // 真实接口打点：farm 环节且 useHsApi=true 时取数，失败返回空数组 → 塘口不再上演示数据
    const needMembers = chainKey === 'farm';
    const EMPTY_HS_POINTS: [MemberApplyMapPoint[], HsPondLocation[]] = [[], []];
    const hsMapPoints: Promise<[MemberApplyMapPoint[], HsPondLocation[]]> =
      (needMembers && HS_API_ENABLED)
        ? Promise.all([
            getMemberApplyMapPoints().catch(() => [] as MemberApplyMapPoint[]),
            fetchAllPondLocations().catch(() => [] as HsPondLocation[]),
          ])
        : Promise.resolve(EMPTY_HS_POINTS);

    // 水质监测点：四条有效坐标 + pointColor 决定监测图标颜色，失败不影响其它图层
    const waterPromise = chainKey === 'farm' && env.iotWaterQuality.enabled
      ? getWaterQualityMapDevices().catch(() => [])
      : Promise.resolve([]);

    // 尾水监测点：12 个村站来自点位 GeoJSON，颜色由 IoT 最新值的四项阈值判定
    const tailWaterPromise = chainKey === 'farm'
      ? getTailWaterMapPoints().catch(() => [])
      : Promise.resolve([]);

    const [poiGeo, seedSubjects, procData, hsPoints, unqualified, waterDevices, tailWaterPoints] = await Promise.all([
      loadGeo('xiantao-poi.geojson'),
      chainKey === 'seed' ? getSeedChain().then(d => d.subjects).catch(() => []) : Promise.resolve([]),
      chainKey === 'proc' ? getProcessChain().catch(() => null) : Promise.resolve(null),
      hsMapPoints,
      needMembers ? loadUnqualifiedIndex() : Promise.resolve(new Map<string, UnqualifiedMeta>()),
      waterPromise,
      tailWaterPromise,
    ]);

    const [hsMembers, hsPonds] = hsPoints;
    // 只保留养殖类会员，商户 / 银行 / 机关等分类不上「养殖户」图层
    const farmMembers = hsMembers.filter(isFarmMember);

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
      const farmerRecords = farmMembers
        .map(farmerFromHsPoint)
        .filter((farmer): farmer is FarmerRecord => !!farmer);
      const farmerByMemberId = new Map<number, FarmerRecord>();
      for (const farmer of farmerRecords) {
        if (farmer.memberId !== undefined) farmerByMemberId.set(farmer.memberId, farmer);
      }

      // 命中名单的养殖户按最新检测日期排序，只保留前 30 户标黄
      const flaggedPhones = pickFlaggedPhones(farmerRecords, unqualified);

      // 养殖户打点：真实接口优先，失败（养殖类会员为空）回退 geojson
      if (farmerRecords.length) {
        for (const [i, farmer] of farmerRecords.entries()) {
          const unqualifiedFarmer = flaggedPhones.has(normalizePhone(farmer.tel));
          addPin(sdk, {
            id: `farmer-hs:${farmer.memberId ?? i}`,
            name: farmer.name,
            lon: farmer.lon, lat: farmer.lat,
            image: unqualifiedFarmer ? PIN_FARMER_UNQUALIFIED : PIN_FARMER_SQUARE,
            iconWidth: PIN_SIZE_SMALL.width,
            iconHeight: PIN_SIZE_SMALL.height,
            preset: LABELS.farmer,
            text: '',
            groups: ['farmer', 'subject'],
            pick: { type: 'farmer', farmer },
            clustered: true,
          });
        }
      }
      // 无真实接口数据时，用 geojson 养殖主体点位兜底
      for (const [i, f] of poiGeo.features.entries()) {
        if (f.geometry.type !== 'Point') continue;
        const kind = f.properties.kind;
        const name = String(f.properties.name || '');
        const coord = f.geometry.coordinates as number[];
        if (!coord || coord.length < 2) continue;
        if (kind === 'subject') {
          if (farmerRecords.length) continue; // 已由真实接口点位覆盖，避免重复
          const farmer: FarmerRecord | null = farmerRecordOf(
            String(f.properties.id || `POI-${i}`), name, coord[0]!, coord[1]!,
          );
          addPin(sdk, {
            id: `farmer:${i}`,
            name,
            lon: coord[0]!, lat: coord[1]!,
            image: farmer && unqualified.has(normalizePhone(farmer.tel))
              ? PIN_FARMER_UNQUALIFIED
              : PIN_FARMER_SQUARE,
            iconWidth: PIN_SIZE_SMALL.width,
            iconHeight: PIN_SIZE_SMALL.height,
            preset: LABELS.farmer,
            text: '',
            groups: ['farmer', 'subject'],
            pick: farmer ? { type: 'farmer', farmer } : undefined,
            clustered: true,
          });
        }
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
        }));
        if (!farmer.pond && list.length) farmer.pond = list.length;
      }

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
        const dot = v.entities.add({
          id: `pond-dot:${pond.id}`,
          position: sdk.Cartesian3.fromDegrees(pond.lon, pond.lat, 3),
          billboard: {
            image: pondMarker(),
            width: 16.5,
            height: 16.5,
            heightReference: sdk.HeightReference.NONE,
            verticalOrigin: sdk.VerticalOrigin.CENTER,
            horizontalOrigin: sdk.HorizontalOrigin.CENTER,
            disableDepthTestDistance: 0,
          },
        }) as MapEntity;
        added.push({ e: dot, groups: ['pond'], lon: pond.lon, lat: pond.lat });
        register(`pond-dot:${pond.id}`, pick);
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
          preset: LABELS.proc,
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

  watch([viewer, activeChain, () => options.enabled?.value ?? true], () => {
    if (viewer.value) void render();
  }, { immediate: true });

  // 主题切换时重绘，保证点位短名标签底色符合设计稿（深/浅两套）
  watch(() => theme.mode, () => {
    if (viewer.value) void render();
  });

  watch(hiddenLayers, applyVisibility, { deep: true });
  watch(() => region.selected, applyVisibility);

  return {
    render,
    clear,
    requestFit,
    setSelectedSubject,
    setSelectionPoint,
    loadFarmerProfile,
    loadFarmerPonds,
    selectFarmer,
    selectPond,
    selectPondById,
    clearSelection,
    farmerClusterBadges,
    farmerClustersVisible,
  };
}
