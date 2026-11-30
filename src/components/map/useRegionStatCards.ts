import { onBeforeUnmount, ref, shallowRef, watch, type Ref } from 'vue';
import { findDivisionAt, type AdministrativeDivision } from './administrativeDivisions';
import {
  HS_API_ENABLED,
  getBaolianDrillDown,
  getMemberApplyMapPoints,
  type BaolianAreaStats,
} from '@/api/hs-api';

/** 卡片像素尺寸：背景图 105×86（自带底部尖角）等比放大，宽 220 → 高 180（HTML 覆盖层按此做防重叠） */
export const REGION_CARD_WIDTH = 220;
export const REGION_CARD_HEIGHT = Math.round((REGION_CARD_WIDTH * 86) / 105);

/** 缩放层级阈值（相机高度）：带滞后带，避免临界闪烁 */
const ENTER_COMMUNITY_HEIGHT = 30000;
const EXIT_COMMUNITY_HEIGHT = 38000;
const ENTER_POINT_HEIGHT = 9000;
const EXIT_POINT_HEIGHT = 14000;
/** 乡镇级卡片 CSS 相对锚点上抬 34px，避让计算需同步 */
const DISTRICT_LIFT = 34;
/** 落点判定最大距离（度，约 20km），超出视为市域外 */
const MAX_DISTRICT_DISTANCE_DEG = 0.2;
/** 包联统计镇名与 WFS 区划名称不一致时的别名（保证 17 个镇都有卡片锚点） */
const TOWN_ALIAS: Record<string, string> = {
  沔城: '沔城回族镇',
  龙华山: '龙华山街道',
};

/** 地图缩放对应的业务层级：乡镇统计 → 村级统计 → 村级养殖户点位 */
export type RegionStatLevel = 'district' | 'community' | 'point';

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
  town: string;
  village: string | null;
  pondCount: number | null;
  farmerCount: number | null;
  cageCount: number | null;
  area: number | null;
}

interface PointAnchor {
  lon: number;
  lat: number;
}

/** 单次拉取的养殖户点位，作为乡镇 / 村级卡片的锚点来源（不读本地 JSON） */
interface ApiFarmerPoint extends PointAnchor {
  address: string;
}

function toNum(value: unknown): number | null {
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

/** 包联统计行 → 卡片四指标：同一接口同一次返回，无需跨表拼接 */
function toMerged(row: BaolianAreaStats): MergedStat {
  const name = (row.village || row.town || '').trim();
  return {
    key: name || `${row.town}|${row.village ?? ''}`,
    name,
    town: row.town,
    village: row.village,
    pondCount: toNum(row.pondCount),
    farmerCount: toNum(row.farmerCount),
    cageCount: toNum(row.totalCageCount),
    area: toNum(row.totalArea),
  };
}

/** 一组点的中心（均值），过滤越界坐标 */
function centerOf(points: PointAnchor[]): PointAnchor | null {
  if (!points.length) return null;
  const lon = points.reduce((sum, p) => sum + p.lon, 0) / points.length;
  const lat = points.reduce((sum, p) => sum + p.lat, 0) / points.length;
  return Number.isFinite(lon) && Number.isFinite(lat) ? { lon, lat } : null;
}

/**
 * 判定屏幕中心落点所属乡镇：
 * 1. WFS 乡镇面精确命中优先；
 * 2. WFS 不通时，用接口点位推导的乡镇质心最近邻反查。
 */
function resolveDistrictAt(
  lon: number,
  lat: number,
  divisions: AdministrativeDivision[],
  towns: Map<string, PointAnchor>,
): string | null {
  if (!Number.isFinite(lon) || !Number.isFinite(lat) || !towns.size) return null;
  const division = findDivisionAt(divisions, lon, lat);
  if (division && towns.has(division.name)) return division.name;

  const cosLat = Math.cos((lat * Math.PI) / 180);
  let best: string | null = null;
  let bestDistance = Infinity;
  for (const [name, center] of towns) {
    const d = Math.hypot((center.lon - lon) * cosLat, center.lat - lat);
    if (d < bestDistance) {
      bestDistance = d;
      best = name;
    }
  }
  return bestDistance <= MAX_DISTRICT_DISTANCE_DEG ? best : null;
}

/**
 * 地图区划统计卡片：
 * - 全市（相机高度 > 进入阈值）：按乡镇显示养殖户 / 面积 / 塘口 / 网箱；
 * - 放大进入某镇（高度 < 进入阈值，> 点位阈值）：显示该镇各村组同组指标；
 * - 继续放大（高度 < 点位阈值）：卡片让位给该村养殖户点位。
 * 所有统计与锚点均来自接口 / WFS 区划，不使用本地 JSON 数据。
 */
export function useRegionStatCards(
  viewer: Ref<MapViewer | undefined>,
  divisions: Ref<AdministrativeDivision[]>,
  enabled: Ref<boolean>,
) {
  const cards = ref<RegionStatCard[]>([]);
  const level = ref<RegionStatLevel>('district');
  const activeDistrict = ref<string | null>(null);
  const activeVillage = ref<string | null>(null);
  const districtStats = shallowRef<MergedStat[]>([]);
  const communityStats = shallowRef<Record<string, MergedStat[]>>({});
  const townCentroids = shallowRef<Map<string, PointAnchor>>(new Map());
  const villageCentroids = shallowRef<Map<string, PointAnchor>>(new Map());
  const loading = ref(false);

  /** 接口点位缓存：锚点推导与 villages 匹配共用，避免重复请求 */
  let farmerPoints: ApiFarmerPoint[] = [];
  const pendingDistricts = new Set<string>();
  let loaded = false;
  let disposed = false;
  let raf = 0;
  let unbindCamera: (() => void) | undefined;
  let unbindCameraChanged: (() => void) | undefined;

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
    if (!v || v.isDestroyed() || !enabled.value || level.value === 'point') {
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
    // 村级数据尚未到达 / 下钻为空时回退乡镇级，避免缩放后卡片全空
    const showCommunity = communityRows.length > 0;

    if (!showCommunity) {
      for (const stat of districtStats.value) {
        const center = townCentroids.value.get(stat.name);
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
        const centroid = villageCentroids.value.get(`${stat.town}|${stat.name}`);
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

    // 指标越大越优先；位移避让只做卡片之间的错位，不再往安全区挤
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
    const liftOf = (cardLevel: 'district' | 'community') =>
      cardLevel === 'district' ? DISTRICT_LIFT : 0;
    for (const item of raw) {
      const point = project(item.lon, item.lat);
      if (!point) continue;
      // 只过滤彻底屏外的锚点；落在左右面板下方的卡片照常渲染，由面板层级遮住
      if (point.x < -W || point.x > width + W || point.y < -H || point.y > height + H) continue;
      const lift = liftOf(item.level);
      const rectOf = (x: number, y: number) => ({
        left: x - W / 2,
        top: y - H - lift,
        right: x + W / 2,
        bottom: y - lift,
      });
      let chosen: { x: number; y: number } | undefined;
      for (const offset of offsets) {
        const x = point.x + offset.dx;
        const y = point.y + offset.dy;
        const rect = rectOf(x, y);
        if (rect.top < 4 || rect.bottom > height - 4) continue;
        if (placed.some(itemRect => overlaps(rect, itemRect, gap))) continue;
        chosen = { x, y };
        placed.push(rect);
        break;
      }
      // 社区级放不下就跳过；乡镇级保留原位，与面板重叠时由面板盖住
      if (!chosen) {
        if (collision) continue;
        chosen = { x: point.x, y: point.y };
        placed.push(rectOf(point.x, point.y));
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

  /**
   * 锚点全部由接口推导：
   * - 乡镇：/member-applies/map 点位按地址中的乡镇名聚合；无点位的乡镇退回 WFS 面中心。
   * - 村组：点位按「镇名 + 村名」命中地址取中心；无点位的村围绕镇中心按黄金角铺开。
   */
  function buildAnchors(townNames: string[]) {
    const towns = townNames.slice().sort((a, b) => b.length - a.length);
    const byTown = new Map<string, PointAnchor[]>();
    for (const point of farmerPoints) {
      const town = towns.find(name => point.address.includes(name));
      if (!town) continue;
      const list = byTown.get(town) || [];
      list.push({ lon: point.lon, lat: point.lat });
      byTown.set(town, list);
    }
    const nextTowns = new Map<string, PointAnchor>();
    for (const [name, list] of byTown) {
      const center = centerOf(list);
      if (center) nextTowns.set(name, center);
    }
    // WFS 乡镇面中心兜底：保证 17 个乡镇都能定位，不依赖本地质心 JSON
    for (const division of divisions.value) {
      const name = Object.keys(TOWN_ALIAS).find(key => TOWN_ALIAS[key] === division.name) || division.name;
      if (!nextTowns.has(name)) {
        nextTowns.set(name, { lon: division.center[0], lat: division.center[1] });
      }
    }
    // 沙湖原种场无独立 WFS 面，借用沙湖镇中心并轻微偏移，避免与沙湖镇卡片重叠
    const shaHu = nextTowns.get('沙湖镇');
    if (shaHu) {
      nextTowns.set('沙湖原种场', { lon: shaHu.lon + 0.035, lat: shaHu.lat + 0.012 });
    }
    townCentroids.value = nextTowns;

    // 已有村级锚点保留（下钻过的镇），其余按新点位重算
    const nextVillages = new Map<string, PointAnchor>();
    for (const rows of Object.values(communityStats.value)) {
      for (const [i, row] of rows.entries()) {
        const matched = farmerPoints.filter(point =>
          point.address.includes(row.town) && !!row.village && point.address.includes(row.village),
        );
        const center = centerOf(matched) ?? aroundTown(row.town, i, rows.length);
        if (center) nextVillages.set(`${row.town}|${row.name}`, center);
      }
    }
    villageCentroids.value = nextVillages;
    schedule();
  }

  /** 无点位村组的确定性铺开：以乡镇中心为原点，黄金角 + 半径递增 */
  function aroundTown(town: string, index: number, total: number): PointAnchor | null {
    const center = townCentroids.value.get(town);
    if (!center) return null;
    const radius = 0.014 * Math.sqrt(index + 1) * Math.max(0.35, Math.min(1.5, total / 20));
    const angle = index * 2.399963;
    return {
      lon: center.lon + (radius * Math.cos(angle)) / Math.cos((center.lat * Math.PI) / 180),
      lat: center.lat + radius * Math.sin(angle),
    };
  }

  async function ensureCommunity(town: string) {
    if (!town || communityStats.value[town] || pendingDistricts.has(town)) return;
    pendingDistricts.add(town);
    loading.value = true;
    try {
      const rows = await getBaolianDrillDown({ town, includeUnassigned: false })
        .catch(() => [] as BaolianAreaStats[]);
      const stats = rows.map(toMerged);
      communityStats.value = { ...communityStats.value, [town]: stats };
      for (const [i, row] of stats.entries()) {
        const matched = farmerPoints.filter(point =>
          point.address.includes(row.town) && !!row.village && point.address.includes(row.village),
        );
        const center = centerOf(matched) ?? aroundTown(row.town, i, stats.length);
        if (!center) continue;
        villageCentroids.value = new Map(villageCentroids.value).set(`${row.town}|${row.name}`, center);
      }
    } finally {
      pendingDistricts.delete(town);
      loading.value = false;
      schedule();
    }
  }

  /** 相机中心最近的村组：点位级下钻的目标村 */
  function nearestVillage(district: string, lon: number, lat: number): string | null {
    const rows = communityStats.value[district] || [];
    if (!rows.length) return null;
    let best: string | null = null;
    let bestDistance = Infinity;
    for (const row of rows) {
      const center = villageCentroids.value.get(`${district}|${row.name}`);
      if (!center) continue;
      const d = Math.hypot((center.lon - lon) * Math.cos((lat * Math.PI) / 180), center.lat - lat);
      if (d < bestDistance) {
        bestDistance = d;
        best = row.name;
      }
    }
    return best ?? rows[0]?.name ?? null;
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
    const district = resolveDistrictAt(lon, lat, divisions.value, townCentroids.value);
    // 后端只对部分镇录入了村级区划编码：无下钻数据的镇不切层级
    const drillable = !!district && districtStats.value.some(stat => stat.key === district);

    let nextLevel = level.value;
    let nextDistrict = activeDistrict.value;
    let nextVillage = activeVillage.value;
    if (height > EXIT_COMMUNITY_HEIGHT || !drillable) {
      nextLevel = 'district';
      nextDistrict = null;
      nextVillage = null;
    } else if (level.value === 'point') {
      if (height > EXIT_POINT_HEIGHT) nextLevel = 'community';
      else if (district !== activeDistrict.value) {
        nextDistrict = district;
        nextVillage = nearestVillage(district, lon, lat);
      }
    } else if (height < ENTER_POINT_HEIGHT) {
      const village = district && nearestVillage(district, lon, lat);
      if (village) {
        nextLevel = 'point';
        nextDistrict = district;
        nextVillage = village;
      } else if (level.value === 'community' && height < ENTER_COMMUNITY_HEIGHT && district) {
        nextLevel = 'community';
        nextDistrict = district;
        nextVillage = null;
      }
    } else if (level.value === 'community') {
      if (district !== activeDistrict.value) {
        nextDistrict = district;
        nextVillage = null;
      }
    } else if (height < ENTER_COMMUNITY_HEIGHT && district) {
      nextLevel = 'community';
      nextDistrict = district;
      nextVillage = null;
    }

    if (nextLevel === 'community' && nextDistrict && !communityStats.value[nextDistrict]) {
      void ensureCommunity(nextDistrict);
    }
    if (nextLevel !== level.value || nextDistrict !== activeDistrict.value || nextVillage !== activeVillage.value) {
      level.value = nextLevel;
      activeDistrict.value = nextDistrict;
      activeVillage.value = nextVillage;
    }
    schedule();
  }

  function bindCamera() {
    const v = viewer.value;
    if (!v || v.isDestroyed()) return;
    unbindCamera?.();
    unbindCameraChanged?.();
    // moveEnd 负责层级判定；平移/缩放过程中逐帧重投影，卡片不脱锚
    unbindCamera = v.scene.camera.moveEnd.addEventListener(() => syncLevelFromCamera());
    unbindCameraChanged = v.scene.camera.changed.addEventListener(() => schedule());
    window.addEventListener('resize', schedule);
    syncLevelFromCamera();
  }

  async function load() {
    if (loaded || !enabled.value) return;
    loaded = true;
    if (!HS_API_ENABLED) return;
    loading.value = true;
    try {
      const [rows, points] = await Promise.all([
        // 乡镇级卡片取 drill-down 第一层，与 TOP5 同源；村级下钻仍走同一接口
        getBaolianDrillDown({ includeUnassigned: false }).catch(() => [] as BaolianAreaStats[]),
        getMemberApplyMapPoints().catch(() => [] as Awaited<ReturnType<typeof getMemberApplyMapPoints>>),
      ]);
      farmerPoints = points
        .map(point => ({
          lon: Number(point.longitude),
          lat: Number(point.latitude),
          address: point.address || '',
        }))
        .filter(point => Number.isFinite(point.lon) && Number.isFinite(point.lat));
      districtStats.value = rows.map(toMerged);
      buildAnchors(rows.map(row => row.town));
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

  // WFS 面到达晚于接口时，补上无点位乡镇的质心锚点
  watch(divisions, () => {
    if (districtStats.value.length) buildAnchors(districtStats.value.map(stat => stat.town));
  }, { deep: false });

  // WFS 区划 / 统计异步到达后重判层级，否则首屏缩放不会下钻
  watch([divisions, districtStats, communityStats, townCentroids, villageCentroids], () => {
    syncLevelFromCamera();
  }, { deep: false });

  onBeforeUnmount(() => {
    disposed = true;
    if (raf) cancelAnimationFrame(raf);
    unbindCamera?.();
    unbindCameraChanged?.();
    window.removeEventListener('resize', schedule);
  });

  return { cards, level, activeDistrict, activeVillage, loading };
}
