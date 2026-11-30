import { watch, type Ref } from 'vue';
import { COMMUNITY_LAYER } from '@/modules/map-layers/catalog';
import { useThemeStore } from '@/stores/theme';
import { findDivisionAt, type AdministrativeDivision } from './administrativeDivisions';
import { createAdministrativeLines, fetchAdministrativeFeatures } from './administrativeWfs';
import { getMapContentViewport } from './mapContentViewport';
import { findVisibleTownship } from './visibleTownship';

// 社区界线比统计卡片更早出现，退出阈值略高以避免临界缩放闪烁。
const ENTER_HEIGHT = 50000;
const EXIT_HEIGHT = 58000;

export function useCommunityBoundaries(
  viewer: Ref<MapViewer | undefined>, divisions: Ref<AdministrativeDivision[]>, enabled: Ref<boolean>,
) {
  const theme = useThemeStore();
  watch(viewer, (current, _, cleanup) => {
    if (!current || !COMMUNITY_LAYER || !window.Cesium) return;
    const map = current;
    const layer = COMMUNITY_LAYER;
    const sdk = window.Cesium;
    const { service } = layer;
    let source: Awaited<ReturnType<typeof createAdministrativeLines>> | undefined;
    let inFlight: AbortController | undefined;
    let timer: number | undefined;
    let query = '';
    let detailed = false;
    let activeCode: string | undefined;

    function clear() {
      window.clearTimeout(timer);
      inFlight?.abort();
      inFlight = undefined;
      if (source && !map.isDestroyed()) {
        map.dataSources.remove(source, true);
        map.scene.requestRender();
      }
      source = undefined;
    }

    async function load(code: string, color: string) {
      const controller = new AbortController();
      inFlight = controller;
      const timeout = window.setTimeout(() => controller.abort(), 15000);
      try {
        // 同一镇街只请求一次，平移至另一镇街后才重新加载它所属的社区村。
        const data = await fetchAdministrativeFeatures(layer, controller.signal, `upcode = '${code}'`);
        const features = data.features.filter(feature => String(feature.properties?.upcode) === code);
        if (!features.length || inFlight !== controller || map.isDestroyed()) return;
        const next = await createAdministrativeLines(sdk, { ...data, features }, service.srsName, color, 2);
        if (inFlight !== controller || map.isDestroyed()) return;
        next.name = layer.name;
        next.show = false;
        await map.dataSources.add(next);
        if (map.isDestroyed()) return;
        if (inFlight !== controller) {
          map.dataSources.remove(next, true);
          return;
        }
        source = next;
        next.show = true;
        map.scene.requestRender();
      } catch (error) {
        if (inFlight === controller && !map.isDestroyed()) {
          query = '';
          console.warn('[map] 视域内社区区划加载失败', error);
        }
      } finally {
        window.clearTimeout(timeout);
        if (inFlight === controller) inFlight = undefined;
      }
    }

    function sync() {
      if (map.isDestroyed()) return;
      const height = map.camera.positionCartographic.height;
      detailed = detailed ? height <= EXIT_HEIGHT : height <= ENTER_HEIGHT;
      const view = enabled.value && detailed && getMapContentViewport(map, sdk);
      if (!enabled.value || !detailed) {
        activeCode = undefined;
      } else if (view) {
        // 六成面积只用于进入社区层级。进入后放大仍保留当前镇街，拖动跨镇时按地图中心切换。
        const town = activeCode
          ? findDivisionAt(divisions.value, ...view.center)
          : findVisibleTownship(divisions.value, view.corners, view.center);
        if (town) activeCode = town.code.slice(0, 9);
      }
      const color = theme.mode === 'dark' ? '#6eddf7' : '#1689bc';
      const code = activeCode;
      const next = code ? `${code}|${color}` : '';
      if (query === next) return;
      clear();
      query = next;
      if (code) timer = window.setTimeout(() => void load(code, color), 180);
    }

    const stopMove = map.scene.camera.moveEnd.addEventListener(sync);
    const stopWatch = watch([enabled, divisions, () => theme.mode], sync, { immediate: true });
    window.addEventListener('resize', sync);
    cleanup(() => {
      stopMove();
      stopWatch();
      window.removeEventListener('resize', sync);
      clear();
    });
  }, { immediate: true });
}
