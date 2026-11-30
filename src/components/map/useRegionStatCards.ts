import { onBeforeUnmount, ref, shallowRef, watch, type Ref } from 'vue';
import { env } from '@/config/env';
import { findDivisionAt, type AdministrativeDivision } from './administrativeDivisions';
import {
  HS_API_ENABLED,
  getMemberApplyStatsDrillDown,
  getPondLocationStatsDrillDown,
  type MemberApplyAreaStats,
  type PondLocationAreaStats,
} from '@/api/hs-api';

/** 卡片像素尺寸：背景图 105×86（自带底部尖角）等比放大，宽 220 → 高 180（HTML 覆盖层按此做防重叠） */
export const REGION_CARD_WIDTH = 220;
export const REGION_CARD_HEIGHT = Math.round((REGION_CARD_WIDTH * 86) / 105);

/** 缩放层级阈值（相机高度）：进入社区级 / 退回区镇级的滞后带，避免临界闪烁 */
const ENTER_COMMUNITY_HEIGHT = 30000;
const EXIT_COMMUNITY_HEIGHT = 38000;
/** WFS 乡镇面不可达时，本地质心兜底判定的最大距离（度，约 20km），超出视为市域外 */
const MAX_DISTRICT_DISTANCE_DEG = 0.2;

const CENTROID_URL = `${env.baseUrl}data/xiantao-village-centroids.json`;
/** 乡镇质心：不依赖 WFS 边界，保证 WFS 失败时乡镇卡片仍可定位 */
const TOWN_CENTROID_URL = `${env.baseUrl}data/xiantao-town-centroids.json`;

export interface RegionStatCard {
  key: string;
  name: string;
  level: 'district' | 'community';
  pondCount: number | null;
  farmerCount: number | null;
  cageCount: number | null;
  area: number | null;
  /** 锚点屏幕坐标（Cesium 画布内部像素，与舞台 scale 兼容） */
  x: number;
  y: number;
}

interface MergedStat {
  key: string;
  name: string;
  pondCount: number | null;
  farmerCount: number | null;
  cageCount: number | null;
  area: number | null;
}

export interface VillageCentroid {
  code: string;
  name: string;
  town: string;
  lon: number;
  lat: number;
}

function toNum(value: unknown): number | null {
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

/** 按区镇名 / 社区码把塘口（塘口数）与养殖户（户数·网箱·面积）两套统计合并成一行 */
function mergeRows(
  memberRows: MemberApplyAreaStats[],
  pondRows: PondLocationAreaStats[],
  level: 'district' | 'community',
): MergedStat[] {
  const map = new Map<string, MergedStat>();
  const keyOf = (row: { areaName?: string; areaCode?: string; communityCode?: string | null }) =>
    (level === 'community'
      ? row.communityCode || row.areaCode || ''
      : row.areaName || ''
    ).trim();

  const ensure = (row: MemberApplyAreaStats | PondLocationAreaStats) => {
    const key = keyOf(row);
    if (!key) return null;
    let item = map.get(key);
    if (!item) {
      item = {
        key,
        name:
          level === 'community'
            ? row.communityName || row.areaName || ''
            : row.areaName || '',
        pondCount: null,
        farmerCount: null,
        cageCount: null,
        area: null,
      };
      map.set(key, item);
    }
    return item;
  };

  for (const row of memberRows) {
    const item = ensure(row);
    if (!item) continue;
    item.farmerCount = toNum(row.memberCount);
    item.cageCount = toNum(row.totalCageNumber);
    item.area = toNum(row.totalArea);
  }
  for (const row of pondRows) {
    const item = ensure(row);
    if (!item) continue;
    item.pondCount = toNum(row.locationCount);
  }
  return [...map.values()];
}

/**
 * 判定屏幕中心落点所属区镇（不依赖 WFS）：
 * 1. WFS 乡镇面精确命中优先；
 * 2. WFS 不可达（政务内网常见）时，用本地村级质心（755 个、自带 town）最近邻反查所属镇；
 * 3. 村级质心表未加载时退回 19 个乡镇质心最近邻。
 * 返回名称限定在乡镇质心表内，保证后续下钻接口一定有对应数据。
 */
export function resolveDistrictAt(
  lon: number,
  lat: number,
  divisions: AdministrativeDivision[],
  villages: Map<string, VillageCentroid>,
  towns: Map<string, { lon: number; lat: number }>,
): string | null {
  if (!Number.isFinite(lon) || !Number.isFinite(lat) || !towns.size) return null;
  const division = findDivisionAt(divisions, lon, lat);
  if (division && towns.has(division.name)) return division.name;

  const cosLat = Math.cos((lat * Math.PI) / 180);
  const distance = (aLon: number, aLat: number) => Math.hypot((aLon - lon) * cosLat, aLat - lat);
  let best: string | null = null;
  let bestDistance = Infinity;
  for (const village of villages.values()) {
    if (!towns.has(village.town)) continue;
    const d = distance(village.lon, village.lat);
    if (d < bestDistance) {
      bestDistance = d;
      best = village.town;
    }
  }
  if (best && bestDistance <= MAX_DISTRICT_DISTANCE_DEG) return best;

  // 村级质心表未加载 / 落点远离所有村时，退回乡镇质心最近邻
  best = null;
  bestDistance = Infinity;
  for (const [name, center] of towns) {
    const d = distance(center.lon, center.lat);
    if (d < bestDistance) {
      bestDistance = d;
      best = name;
    }
  }
  return bestDistance <= MAX_DISTRICT_DISTANCE_DEG ? best : null;
}

/**
 * 地图区划统计卡片：
 * - 全市（相机高度 > 阈值）：按乡镇显示塘口 / 养殖户 / 网箱 / 面积；
 * - 放大进入某镇（高度 < 进入阈值）：下钻显示该镇各村/社区同一组指标；
 * - 卡片以 HTML 覆盖层渲染，锚点为乡镇面中心 / 村级质心。
 */
export function useRegionStatCards(
  viewer: Ref<MapViewer | undefined>,
  divisions: Ref<AdministrativeDivision[]>,
  enabled: Ref<boolean>,
) {
  const cards = ref<RegionStatCard[]>([]);
  const level = ref<'district' | 'community'>('district');
  const activeDistrict = ref<string | null>(null);
  const districtStats = shallowRef<MergedStat[]>([]);
  const communityStats = shallowRef<Record<string, MergedStat[]>>({});
  const centroids = shallowRef<Map<string, VillageCentroid>>(new Map());
  const townCentroids = shallowRef<Map<string, { lon: number; lat: number }>>(new Map());
  const loading = ref(false);

  /** 正在拉取的区镇，避免重复请求 */
  const pendingDistricts = new Set<string>();
  let loaded = false;
  let disposed = false;
  let raf = 0;
  let unbindCamera: (() => void) | undefined;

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

  /** 屏幕矩形相交（带间隙） */
  function overlaps(
    a: { left: number; top: number; right: number; bottom: number },
    b: { left: number; top: number; right: number; bottom: number },
    gap: number,
  ) {
    return !(
      a.right + gap < b.left
      || a.left - gap > b.right
      || a.bottom + gap < b.top
      || a.top - gap > b.bottom
    );
  }

  function build() {
    raf = 0;
    const v = viewer.value;
    if (!v || v.isDestroyed() || !enabled.value) {
      cards.value = [];
      return;
    }
    const canvas = v.scene.canvas;
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;

    type RawCard = Omit<RegionStatCard, 'x' | 'y'> & { lon: number; lat: number; priority: number };
    const raw: RawCard[] = [];
    const communityRows = level.value === 'community' && activeDistrict.value
      ? communityStats.value[activeDistrict.value] || []
      : [];
    // 村级数据尚未到达 / 下钻为空时回退区镇级，避免缩放后卡片全空
    const showCommunity = communityRows.length > 0;

    if (!showCommunity) {
      for (const stat of districtStats.value) {
        const local = townCentroids.value.get(stat.name);
        const division = local ? undefined : divisions.value.find(item => item.name === stat.name);
        const center = local ?? (division ? { lon: division.center[0], lat: division.center[1] } : undefined);
        if (!center) continue;
        raw.push({
          key: stat.key,
          name: stat.name,
          level: 'district',
          pondCount: stat.pondCount,
          farmerCount: stat.farmerCount,
          cageCount: stat.cageCount,
          area: stat.area,
          lon: center.lon,
          lat: center.lat,
          priority: stat.area ?? 0,
        });
      }
    } else {
      for (const stat of communityRows) {
        const centroid = centroids.value.get(stat.key);
        if (!centroid) continue;
        raw.push({
          key: stat.key,
          name: stat.name,
          level: 'community',
          pondCount: stat.pondCount,
          farmerCount: stat.farmerCount,
          cageCount: stat.cageCount,
          area: stat.area,
          lon: centroid.lon,
          lat: centroid.lat,
          priority: stat.area ?? 0,
        });
      }
    }

    // 指标越大越优先；两级都用位移避让，社区级放不下才丢弃，区镇级兜底保证可见
    raw.sort((a, b) => b.priority - a.priority);
    const collision = showCommunity;
    const placed: Array<{ left: number; top: number; right: number; bottom: number }> = [];
    const result: RegionStatCard[] = [];
    const gap = 6;
    // 卡片宽度随内容自适应，避让按实际渲染尺寸估算
    const W = 275;
    const H = 132;
    const stepX = W * 0.65;
    const stepY = H + gap;
    const offsets = [
      { dx: 0, dy: 0 },
      { dx: -stepX, dy: 0 },
      { dx: stepX, dy: 0 },
      { dx: 0, dy: -stepY },
      { dx: 0, dy: stepY },
      { dx: -stepX, dy: -stepY },
      { dx: stepX, dy: -stepY },
      { dx: -stepX, dy: stepY },
      { dx: stepX, dy: stepY },
    ];
    for (const item of raw) {
      const point = project(item.lon, item.lat);
      if (!point) continue;
      // 视口外的区划直接跳过：社区级有数百个村，屏外点不该参与避让挤掉屏内卡片
      if (point.x < -W || point.x > width + W || point.y < -H || point.y > height + H) continue;
      let chosen: { x: number; y: number } | undefined;
      for (const offset of offsets) {
        const x = point.x + offset.dx;
        const y = point.y + offset.dy;
        const rect = {
          left: x - W / 2,
          top: y - H,
          right: x + W / 2,
          bottom: y,
        };
        if (rect.left < 4 || rect.right > width - 4 || rect.top < 4 || rect.bottom > height - 4) continue;
        if (placed.some(itemRect => overlaps(rect, itemRect, gap))) continue;
        chosen = { x, y };
        placed.push(rect);
        break;
      }
      // 社区级放不下就跳过；区镇级兜底放原位，避免重点镇卡片消失
      if (!chosen) {
        if (collision) continue;
        const rect = {
          left: point.x - W / 2,
          top: point.y - H,
          right: point.x + W / 2,
          bottom: point.y,
        };
        placed.push(rect);
        chosen = { x: point.x, y: point.y };
      }
      result.push({
        key: item.key,
        name: item.name,
        level: item.level,
        pondCount: item.pondCount,
        farmerCount: item.farmerCount,
        cageCount: item.cageCount,
        area: item.area,
        x: chosen.x,
        y: chosen.y,
      });
    }
    cards.value = result;
  }

  function schedule() {
    if (disposed) return;
    if (raf) cancelAnimationFrame(raf);
    raf = requestAnimationFrame(build);
  }

  async function loadCentroids() {
    try {
      const res = await fetch(CENTROID_URL);
      if (!res.ok) return;
      const list = (await res.json()) as VillageCentroid[];
      const map = new Map<string, VillageCentroid>();
      for (const item of list) {
        if (item && item.code && Number.isFinite(item.lon) && Number.isFinite(item.lat)) {
          map.set(item.code, item);
        }
      }
      centroids.value = map;
      schedule();
    } catch {
      // 质心表不可用时村级卡片不显示，不影响底图
    }
  }

  async function loadTownCentroids() {
    try {
      const res = await fetch(TOWN_CENTROID_URL);
      if (!res.ok) return;
      const list = (await res.json()) as Array<{ name: string; lon: number; lat: number }>;
      const map = new Map<string, { lon: number; lat: number }>();
      for (const item of list) {
        if (item && item.name && Number.isFinite(item.lon) && Number.isFinite(item.lat)) {
          map.set(item.name, { lon: item.lon, lat: item.lat });
        }
      }
      townCentroids.value = map;
      schedule();
    } catch {
      // 质心表不可用时回退 WFS 乡镇面中心
    }
  }

  async function loadDistrictStats() {
    const [memberRows, pondRows] = await Promise.all([
      getMemberApplyStatsDrillDown({ includeUnassigned: false }).catch(() => [] as MemberApplyAreaStats[]),
      getPondLocationStatsDrillDown({ includeUnassigned: false }).catch(() => [] as PondLocationAreaStats[]),
    ]);
    districtStats.value = mergeRows(memberRows, pondRows, 'district');
    schedule();
  }

  async function ensureCommunity(district: string) {
    if (!district || communityStats.value[district] || pendingDistricts.has(district)) return;
    pendingDistricts.add(district);
    loading.value = true;
    try {
      const [memberRows, pondRows] = await Promise.all([
        getMemberApplyStatsDrillDown({ district, includeUnassigned: false })
          .catch(() => [] as MemberApplyAreaStats[]),
        getPondLocationStatsDrillDown({ district, includeUnassigned: false })
          .catch(() => [] as PondLocationAreaStats[]),
      ]);
      communityStats.value = {
        ...communityStats.value,
        [district]: mergeRows(memberRows, pondRows, 'community'),
      };
    } finally {
      pendingDistricts.delete(district);
      loading.value = false;
      schedule();
    }
  }

  /** 相机中心落点 + 高度 → 当前应显示的层级；带滞后带 */
  function syncLevelFromCamera() {
    const v = viewer.value;
    const sdk = window.Cesium;
    if (!v || v.isDestroyed() || !sdk || !enabled.value) return;
    const canvas = v.scene.canvas;
    const center = new sdk.Cartesian2(canvas.clientWidth / 2, canvas.clientHeight / 2);
    const world = v.camera.pickEllipsoid(center, v.scene.globe.ellipsoid);
    const cartographic = world ? sdk.Cartographic.fromCartesian(world) : undefined;
    const lon = cartographic ? sdk.Math.toDegrees(cartographic.longitude) : NaN;
    const lat = cartographic ? sdk.Math.toDegrees(cartographic.latitude) : NaN;
    const height = v.camera.positionCartographic.height;
    // WFS 乡镇面属政务内网，不通时回退本地质心，保证区划下钻不依赖 WFS
    const district = resolveDistrictAt(lon, lat, divisions.value, centroids.value, townCentroids.value);
    // 后端只对部分镇录入了村级区划编码：无下钻数据的镇不切层级，避免缩放后卡片全空
    const drillable = !!district && districtStats.value.some(stat => stat.key === district);

    let nextLevel = level.value;
    let nextDistrict = activeDistrict.value;
    if (level.value === 'community') {
      if (height > EXIT_COMMUNITY_HEIGHT || !drillable) {
        nextLevel = 'district';
        nextDistrict = null;
      } else if (district !== activeDistrict.value) {
        // 平移到相邻镇：直接切到该镇村级数据，不退回全市
        nextDistrict = district;
      }
    } else if (height < ENTER_COMMUNITY_HEIGHT && drillable) {
      nextLevel = 'community';
      nextDistrict = district;
    }

    if (nextLevel !== level.value || nextDistrict !== activeDistrict.value) {
      level.value = nextLevel;
      activeDistrict.value = nextDistrict;
      if (nextLevel === 'community' && nextDistrict) void ensureCommunity(nextDistrict);
    }
    schedule();
  }

  function bindCamera() {
    const v = viewer.value;
    if (!v || v.isDestroyed()) return;
    unbindCamera?.();
    unbindCamera = v.scene.camera.moveEnd.addEventListener(() => syncLevelFromCamera());
    window.addEventListener('resize', schedule);
    syncLevelFromCamera();
  }

  async function load() {
    if (loaded || !enabled.value) return;
    loaded = true;
    if (!HS_API_ENABLED) return;
    loading.value = true;
    try {
      await Promise.all([loadCentroids(), loadTownCentroids(), loadDistrictStats()]);
    } finally {
      loading.value = false;
      schedule();
    }
  }

  watch(viewer, target => {
    if (!target || target.isDestroyed()) return;
    bindCamera();
    void load();
  }, { immediate: true });

  watch(enabled, on => {
    if (on) void load();
    else cards.value = [];
  }, { immediate: true });

  // 区划 / 统计 / 质心均异步到达：到位后重新判定层级，
  // 否则首屏（WFS 与质心未加载完）会一直停在乡镇级，缩放也不会下钻
  watch([divisions, districtStats, communityStats, centroids, townCentroids], () => {
    syncLevelFromCamera();
  }, { deep: false });

  onBeforeUnmount(() => {
    disposed = true;
    if (raf) cancelAnimationFrame(raf);
    unbindCamera?.();
    window.removeEventListener('resize', schedule);
  });

  return { cards, level, activeDistrict, loading };
}
