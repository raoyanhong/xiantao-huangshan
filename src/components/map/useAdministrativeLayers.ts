import { onBeforeUnmount, type Ref } from 'vue';
import { ADMINISTRATIVE_LAYERS } from '@/modules/map-layers/catalog';
import type { AdministrativeLayerItem } from '@/config/env';
import { createAdministrativeLines, fetchAdministrativeFeatures } from './administrativeWfs';

async function loadSource(sdk: CesiumSdk, item: AdministrativeLayerItem, signal: AbortSignal) {
  const data = await fetchAdministrativeFeatures(item, signal);
  return createAdministrativeLines(sdk, data, item.service.srsName, item.service.color, 3);
}

export function useAdministrativeLayers(
  viewer: Ref<MapViewer | undefined>,
  enabled: Ref<Record<string, boolean>>,
  reportIssue: (message: string) => void,
) {
  const sources = new Map<string, Awaited<ReturnType<typeof loadSource>>>();
  const pending = new Map<string, AbortController>();

  async function load(map: MapViewer, sdk: CesiumSdk, item: AdministrativeLayerItem) {
    const { id, name } = item;
    const controller = new AbortController();
    pending.set(id, controller);
    const timeout = window.setTimeout(() => controller.abort(), 30000);
    try {
      const source = await loadSource(sdk, item, controller.signal);
      if (pending.get(id) !== controller || map.isDestroyed()) return;
      source.name = name;
      source.show = false;
      await map.dataSources.add(source);
      if (map.isDestroyed()) return;
      if (pending.get(id) !== controller) {
        map.dataSources.remove(source, true);
        return;
      }
      // 加载完成后缓存，取消勾选只隐藏；加载中取消则中断请求。
      sources.set(id, source);
      source.show = true;
      map.scene.requestRender();
    } catch (error) {
      if (pending.get(id) !== controller) return;
      enabled.value = { ...enabled.value, [id]: false };
      reportIssue(`${name}加载失败`);
      console.warn(`[map] ${name} WFS 加载失败`, error);
    } finally {
      window.clearTimeout(timeout);
      if (pending.get(id) === controller) pending.delete(id);
    }
  }

  onBeforeUnmount(() => {
    pending.forEach(controller => controller.abort());
    pending.clear();
    sources.clear();
  });

  function setVisible(id: string, on: boolean) {
    const item = ADMINISTRATIVE_LAYERS.find(layer => layer.id === id);
    if (!item) return;
    const map = viewer.value;
    const sdk = window.Cesium;
    if (!map || map.isDestroyed() || !sdk) return;
    enabled.value = { ...enabled.value, [id]: on };
    const source = sources.get(id);
    if (source) {
      source.show = on;
      map.scene.requestRender();
    } else if (on) {
      if (!pending.has(id)) void load(map, sdk, item);
    } else {
      pending.get(id)?.abort();
      pending.delete(id);
    }
  }

  return setVisible;
}
