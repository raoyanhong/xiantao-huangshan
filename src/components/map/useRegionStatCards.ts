import { onBeforeUnmount, ref, shallowRef, watch, type Ref } from 'vue';
import type { AdministrativeDivision } from './administrativeDivisions';
import {
  HS_API_ENABLED,
  getBaolianDrillDown,
  getMemberApplyMapPoints,
  type BaolianAreaStats,
} from '@/api/hs-api';
import {
  buildTownCentroids, buildVillageCentroids, nearestVillage, resolveDistrictAt, toMerged, villageKey,
  type ApiFarmerPoint, type MergedStat, type PointAnchor,
} from './regionStatData';
import { placeRegionStatCards, showDistrictCardsAtHeight, type RegionStatCard, type RegionStatLevel } from './regionStatLayout';

export type { RegionStatLevel } from './regionStatLayout';

/** 缩放层级阈值（相机高度）：带滞后带，避免临界闪烁 */
const ENTER_COMMUNITY_HEIGHT = 30000;
const EXIT_COMMUNITY_HEIGHT = 38000;
const ENTER_POINT_HEIGHT = 9000;
const EXIT_POINT_HEIGHT = 14000;

/** 根据相机视野切换乡镇统计、村组统计和养殖户点位。 */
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
  let showDistrictCards = false;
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

  function build() {
    raf = 0;
    const v = viewer.value;
    if (!v || v.isDestroyed() || !enabled.value || level.value === 'point') {
      cards.value = [];
      return;
    }
    const district = activeDistrict.value;
    const communityRows = level.value === 'community' && district ? communityStats.value[district] : undefined;
    const showCommunity = !!communityRows?.length;
    // 村组数据未返回或无数据时，沿用同一视野规则显示乡镇气泡。
    if (!showCommunity && !showDistrictCards) {
      cards.value = [];
      return;
    }

    const projected: RegionStatCard[] = [];
    for (const stat of showCommunity ? communityRows : districtStats.value) {
      const center = showCommunity
        ? villageCentroids.value.get(villageKey(stat))
        : townCentroids.value.get(stat.name);
      const point = center && project(center.lon, center.lat);
      if (!point) continue;
      projected.push({
        key: stat.key,
        name: stat.name,
        level: showCommunity ? 'community' : 'district',
        pondCount: stat.pondCount,
        area: stat.area,
        ...point,
      });
    }

    const canvas = v.scene.canvas;
    cards.value = placeRegionStatCards(projected, canvas.clientWidth, canvas.clientHeight);
  }

  function schedule() {
    if (disposed) return;
    if (raf) cancelAnimationFrame(raf);
    raf = requestAnimationFrame(build);
  }

  function buildAnchors(townNames: string[]) {
    const towns = buildTownCentroids(townNames, farmerPoints, divisions.value);
    townCentroids.value = towns;
    // WFS 后到时，用最新乡镇质心重算已下钻村组的锚点。
    villageCentroids.value = new Map(Object.values(communityStats.value).flatMap(rows => [
      ...buildVillageCentroids(rows, farmerPoints, towns),
    ]));
    schedule();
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
      const anchors = buildVillageCentroids(stats, farmerPoints, townCentroids.value);
      villageCentroids.value = new Map([...villageCentroids.value, ...anchors]);
    } finally {
      pendingDistricts.delete(town);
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
    showDistrictCards = showDistrictCardsAtHeight(height, showDistrictCards);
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
        nextVillage = nearestVillage(communityStats.value[district] || [], villageCentroids.value, lon, lat);
      }
    } else if (height < ENTER_POINT_HEIGHT) {
      const village = district && nearestVillage(communityStats.value[district] || [], villageCentroids.value, lon, lat);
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

  function bindCamera(v: MapViewer) {
    // 停止移动后再切换业务层级。拖动中只更新屏幕坐标和避让位置。
    const stopMoveEnd = v.scene.camera.moveEnd.addEventListener(syncLevelFromCamera);
    const view = new Float64Array(16).fill(NaN);
    const projection = new Float64Array(16).fill(NaN);

    // camera.changed 有位移阈值，小幅拖动时依靠渲染帧跟随相机。
    const stopRender = v.scene.postRender.addEventListener(() => {
      if (viewer.value !== v || !enabled.value || level.value === 'point' || !showDistrictCards) return;
      const viewMatrix = v.camera.viewMatrix;
      const projectionMatrix = v.camera.frustum.projectionMatrix;
      let changed = false;
      for (let i = 0; i < view.length; i++) {
        if (view[i] === viewMatrix[i] && projection[i] === projectionMatrix[i]) continue;
        view[i] = viewMatrix[i]!;
        projection[i] = projectionMatrix[i]!;
        changed = true;
      }
      if (!changed) return;

      if (raf) cancelAnimationFrame(raf);
      build();
    });

    window.addEventListener('resize', schedule);
    unbindCamera = () => {
      stopRender();
      stopMoveEnd();
      window.removeEventListener('resize', schedule);
    };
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
    unbindCamera?.();
    unbindCamera = undefined;
    if (!target || target.isDestroyed()) return;
    bindCamera(target);
    void load();
  }, { immediate: true });

  watch(enabled, on => {
    if (on) {
      syncLevelFromCamera();
      void load();
    } else {
      cards.value = [];
    }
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
  });

  return { cards, level, activeDistrict, activeVillage, loading };
}
