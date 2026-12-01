import { watch, type Ref } from 'vue';
import { COMMUNITY_LAYER } from '@/modules/map-layers/catalog';
import { useThemeStore } from '@/stores/theme';
import { findDivisionAt, type AdministrativeDivision } from './administrativeDivisions';
import { createAdministrativeLines, fetchCommunityFeatures } from './administrativeWfs';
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
    let requestId = 0;
    let timer: number | undefined;
    let query = '';
    let detailed = false;
    let activeCode: string | undefined;

    function clear() {
      window.clearTimeout(timer);
      requestId++;
      if (source && !map.isDestroyed()) {
        map.dataSources.remove(source, true);
        map.scene.requestRender();
      }
      source = undefined;
    }

    async function load(code: string, color: string) {
      const request = ++requestId;
      try {
        const data = await fetchCommunityFeatures(layer, code);
        if (!data.features.length || request !== requestId || map.isDestroyed()) return;
        const next = await createAdministrativeLines(sdk, data, service.srsName, color, 2);
        if (request !== requestId || map.isDestroyed()) return;
        next.name = layer.name;
        next.show = false;
        await map.dataSources.add(next);
        if (map.isDestroyed()) return;
        if (request !== requestId) {
          map.dataSources.remove(next, true);
          return;
        }
        source = next;
        next.show = true;
        map.scene.requestRender();
      } catch (error) {
        if (request === requestId && !map.isDestroyed()) {
          query = '';
          console.warn('[map] 视域内社区区划加载失败', error);
        }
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
      // 暖橙黄与影像中的植被、水面及蓝青色镇街边界拉开色差。
      const color = theme.mode === 'dark' ? '#f2c16d' : '#d99d4c';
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
