import { onBeforeUnmount, onMounted, ref, shallowRef, type Ref } from 'vue';
import { env } from '@/config/env';
import { createCatalogImagery, createHbImagery, createXtImagery, createImageryAnnotation, createVector, createVectorAnnotation, serviceUrl } from './mapProviders';
import type { CatalogLayerItem } from '@/config/env';
import { CATALOG_LAYERS, COMMUNITY_LAYER, TOWNSHIP_LAYER } from '@/modules/map-layers/catalog';
import { useAdministrativeLayers } from './useAdministrativeLayers';
import { applyBasemapMode, type BasemapMode } from './mapLayerGroups';
import { createBoundaryMask } from './boundaryMask';
import { createBasemapPlateau, type BasemapPlateau } from './basemapPlateau';
import type { BoundaryArea } from './administrativeDivisions';
import { flyToPoint, lookAtPoint, zoomAtAnchor, zoomByFactor } from './cameraView';

/** 仙桃市中心坐标（用于初始视角，取 env 配置） */
const CENTER = { lon: env.map.longitude, lat: env.map.latitude };
const INITIAL_HEIGHT = env.map.height;
/** 非业务点位的实体 id 前缀：区划标签、边界、选中态辅助图形等，不作为缩放锚点 */
const NON_POINT_ID = /^(division-label|boundary|pick-ring|farmer-sel|farmer-pond|pond-sel|pond-owner-sel)/;

export function useEelMap(container: Ref<HTMLElement | null>) {
  const viewer = shallowRef<MapViewer>();
  const error = ref('');
  let resizeObserver: ResizeObserver | undefined;
  const cleanupFns: Array<() => void> = [];
  let v: MapViewer | undefined;
  /** 区划遮罩层，始终保持在影像层之上、注记之下 */
  let maskLayer: MapImageryLayer | undefined;
  /** 屏幕空间立体侧壁（与市界共用几何），市界重绘时一并重建 */
  let plateau: BasemapPlateau | undefined;
  /** 业务侧可临时关闭装饰，默认开启；config.js 可全局关闭 */
  const plateauVisible = ref(true);
  /** 市界白线实体（WFS 合并或本地兜底） */
  let boundaryEntities: unknown[] = [];
  /** 仙桃 0.5m 影像：不默认加载，按图层开关创建 */
  let xtLayer: MapImageryLayer | undefined;
  const xtEnabled = ref(false);
  /** 目录服务图层：按服务 id 记录显隐，首次勾选时创建 */
  const catalogLayers = new Map<string, MapImageryLayer>();
  const defaultAdministrativeLayers = [TOWNSHIP_LAYER, COMMUNITY_LAYER].flatMap(layer => layer ? [[layer.id, true]] : []);
  const catalogEnabled = ref<Record<string, boolean>>(Object.fromEntries(defaultAdministrativeLayers));
  const setAdministrativeVisible = useAdministrativeLayers(viewer, catalogEnabled, reportIssue);
  /** 当前底图档位：矢量 / 影像 */
  const mode = ref<BasemapMode>('imagery');
  /** 切换中（含连通性探测），避免连点 */
  const switching = ref(false);
  /** 按档位分组的底图图层，切换只改可见性 */
  const groups: Record<BasemapMode, MapImageryLayer[]> = { imagery: [], vector: [] };
  /** 各档位的注记层，切换后需要重新置顶 */
  const annotationLayers: Partial<Record<BasemapMode, MapImageryLayer>> = {};
  let sdkRef: CesiumSdk | undefined;
  /** 底图各服务的失败/降级说明 */
  const layerIssues: string[] = [];

  function reportIssue(message: string) {
    layerIssues.push(message);
    error.value = layerIssues.join('；');
    console.warn(`[map] ${message}`);
  }

  function createViewer(sdk: CesiumSdk, el: HTMLElement): MapViewer {
    const map = new sdk.Map(el, {
      baseLayer: false,
      imageryProvider: false,
      geocoder: false,
      baseLayerPicker: false,
      animation: false,
      timeline: false,
      homeButton: false,
      fullscreenButton: false,
      sceneModePicker: false,
      navigationHelpButton: false,
      selectionIndicator: false,
      infoBox: false,
      skyBox: false,
      skyAtmosphere: false,
      useBrowserRecommendedResolution: false,
    });
    // 与 cockpit 一致：允许倾斜，左键拖动为绕目标的带倾角轨道旋转（仅 rotate 在 3D 下有效）
    map.scene.screenSpaceCameraController.enableTilt = true;
    map.scene.screenSpaceCameraController.enableRotate = true;
    // 关闭 Cesium 原生滚轮缩放：原生以「光标射线与椭球交点」为锚，
    // 悬停在点位图标中部时锚点落在图标底部尖角之外，放大后点位会在屏幕上漂移（视觉上「跑」）。
    // 改由下方 canvas 的 wheel 监听接管，统一走以屏幕中心为锚的 zoomBy（与 +/- 按钮一致）。
    // 保留 PINCH（触屏双指缩放）走原生。
    const wheel = sdk.CameraEventType?.WHEEL;
    if (wheel !== undefined && sdk.CameraEventType?.PINCH !== undefined) {
      map.scene.screenSpaceCameraController.zoomEventTypes = [sdk.CameraEventType.PINCH];
    }
    map.scene.globe.show = true;

    // 底图与地球底色固定，不随主题变化（瓦片不可达时显示固定底色）
    map.scene.globe.baseColor = sdk.Color.fromCssColorString('#cfe0ee');
    // 初始视点：target 113.4/30.19、pitch -60°、height 130000，用 lookAt 反算 range
    lookAtPoint(sdk, map, CENTER.lon, CENTER.lat, INITIAL_HEIGHT);
    return map;
  }

  /**
   * 注册底图图层：失败只记录说明，不影响其余图层。
   * silent=true 时不写入可见提示（全国影像不可达属静默降级，仍保留地球底色与控制台诊断）。
   */
  function registerProvider(label: string, provider: MapImageryProvider, fallback: string, target: BasemapMode, isAnnotation = false, silent = false): MapImageryLayer | undefined {
    if (!v || v.isDestroyed()) return undefined;
    try {
      const layer = v.imageryLayers.addImageryProvider(provider);
      groups[target].push(layer);
      if (isAnnotation) annotationLayers[target] = layer;
      let failures = 0;
      provider.errorEvent?.addEventListener(() => {
        failures += 1;
        // 单个边缘瓦片失败属正常，连续失败才判定服务不可用
        if (failures === 3) {
          if (silent) console.warn(`[map] ${label}瓦片请求失败，${fallback}`);
          else reportIssue(`${label}瓦片请求失败，${fallback}`);
        }
      });
      return layer;
    } catch (e) {
      reportIssue(`${label}初始化失败，${fallback}`);
      console.warn(`[map] ${label} 初始化异常`, e);
      return undefined;
    }
  }

  function addSafely(label: string, fallback: string, create: () => MapImageryProvider, target: BasemapMode, isAnnotation = false, silent = false) {
    try {
      return registerProvider(label, create(), fallback, target, isAnnotation, silent);
    } catch (e) {
      reportIssue(`${label}初始化失败，${fallback}`);
      console.warn(`[map] ${label} 初始化异常`, e);
      return undefined;
    }
  }

  /** 叠放顺序（底→顶）：影像 → 遮罩 → 注记 → 资源点位（实体天然在最上层） */
  function raiseTopLayers() {
    if (!v || v.isDestroyed()) return;
    if (maskLayer?.show) v.imageryLayers.raiseToTop(maskLayer);
    const annotation = annotationLayers[mode.value];
    if (annotation?.show) v.imageryLayers.raiseToTop(annotation);
    // 影像层顺序变化后请求一次渲染，带动侧壁重新投影
    plateau?.refresh();
  }

  function clearBoundary() {
    if (v && !v.isDestroyed()) {
      boundaryEntities.forEach(entity => v!.entities.remove(entity));
      if (maskLayer) v.imageryLayers.remove(maskLayer, true);
    }
    boundaryEntities = [];
    maskLayer = undefined;
    plateau?.destroy();
    plateau = undefined;
  }

  /**
   * 绘制市界白线与市域外围压暗遮罩。
   * 几何由调用方提供：优先 WFS 乡镇面 union，WFS 不可达时才用本地 GeoJSON 兜底。
   */
  function applyBoundary(areas: BoundaryArea[], source: 'wfs' | 'local') {
    const sdk = window.Cesium;
    const target = v;
    if (!target || target.isDestroyed() || !sdk || !areas.length) return;
    clearBoundary();
    maskLayer = target.imageryLayers.addImageryProvider(createBoundaryMask(sdk, areas));
    raiseTopLayers();
    areas.forEach((area, ai) => {
      [area.outer, ...area.inner].forEach((ring, ri) => {
        if (!ring || ring.length < 2) return;
        boundaryEntities.push(target.entities.add({
          id: `boundary:${ai}:${ri}`,
          name: '仙桃市边界',
          polyline: {
            positions: sdk.Cartesian3.fromDegreesArray(ring.flatMap(point => point.slice(0, 2))),
            width: 4,
            material: sdk.Color.fromCssColorString('#d9fbff'),
            clampToGround: false,
            zIndex: 2,
          },
        }));
      });
    });
    // 屏幕空间立体侧壁：与 cockpit 同款渐变侧壁 + 青色市界描边，不改地形与业务对象高程
    if (env.map.plateau.enabled) {
      plateau = createBasemapPlateau(sdk, target, areas, {
        thickness: env.map.plateau.thickness,
        enabled: () => env.map.plateau.enabled && plateauVisible.value,
      });
    }
    if (source === 'local') {
      console.warn('[map] WFS 乡镇区划不可达，市界已回退本地 GeoJSON；本地边界与真实市界可能存在偏移');
    }
    target.scene.requestRender();
  }

  /** WFS 不可达时的兜底：只在拿不到乡镇面时调用 */
  async function loadLocalBoundaryFallback() {
    try {
      const res = await fetch(`${env.baseUrl}data/xiantao-boundary.geojson`);
      if (!res.ok) throw new Error('边界数据不可用');
      const geo = await res.json() as {
        features: Array<{ geometry: { type: string; coordinates: number[][][] | number[][][][] } }>;
      };
      if (!v || v.isDestroyed()) return;
      const areas: BoundaryArea[] = [];
      for (const feature of geo.features) {
        const geometry = feature.geometry;
        const polygons = geometry.type === 'Polygon'
          ? [geometry.coordinates as number[][][]]
          : (geometry.coordinates as number[][][][]);
        for (const rings of polygons) {
          const outer = rings[0];
          if (!outer || outer.length < 3) continue;
          areas.push({ outer, inner: rings.slice(1).filter(ring => ring.length >= 3) });
        }
      }
      if (!areas.length) throw new Error('未找到仙桃市行政区面');
      applyBoundary(areas, 'local');
    } catch (e) {
      console.warn('[map] 本地市界兜底失败，市界保持空白', e);
    }
  }

  /** 仙桃 0.5m 只在影像档、且开关打开时可见；不进 imagery 组，避免被底图切换无条件点亮 */
  function syncXtVisibility() {
    if (xtLayer) xtLayer.show = xtEnabled.value && mode.value === 'imagery';
  }

  /** 按需创建仙桃 0.5m 影像层（默认不加载） */
  function ensureXtLayer(): boolean {
    if (xtLayer) return true;
    if (!v || v.isDestroyed() || !sdkRef) return false;
    if (!env.map.xt.configured) {
      reportIssue('仙桃 0.5m 影像未配置（config.js 的 map.xtWmtsUrl 为空），已保留全国影像');
      return false;
    }
    try {
      const provider = createXtImagery(sdkRef);
      xtLayer = v.imageryLayers.addImageryProvider(provider);
      let failures = 0;
      provider.errorEvent?.addEventListener(() => {
        failures += 1;
        if (failures === 3) reportIssue('仙桃 0.5m 影像瓦片请求失败，已保留全国影像');
      });
      return true;
    } catch (e) {
      reportIssue('仙桃 0.5m 影像初始化失败，已保留全国影像');
      console.warn('[map] 仙桃 0.5m 影像初始化异常', e);
      return false;
    }
  }

  /** 图层开关：打开时按需创建并切回影像档，关闭只改显隐 */
  async function setXtVisible(on: boolean) {
    if (on) {
      if (!ensureXtLayer()) return;
      xtEnabled.value = true;
      if (mode.value !== 'imagery') await setMode('imagery');
      raiseTopLayers();
    } else {
      xtEnabled.value = false;
    }
    syncXtVisibility();
    plateau?.refresh();
    v?.scene.requestRender();
  }

  function syncCatalogVisibility() {
    catalogLayers.forEach((layer, id) => { layer.show = Boolean(catalogEnabled.value[id]); });
  }

  /** 目录服务首次勾选时创建；失败只提示，不影响底图与其它图层 */
  function ensureCatalogLayer(item: CatalogLayerItem): boolean {
    if (catalogLayers.has(item.id)) return true;
    if (!v || v.isDestroyed() || !sdkRef) return false;
    try {
      const provider = createCatalogImagery(sdkRef, item);
      catalogLayers.set(item.id, v.imageryLayers.addImageryProvider(provider));
      let failures = 0;
      provider.errorEvent?.addEventListener(() => {
        failures += 1;
        if (failures === 3) reportIssue(`${item.name}瓦片请求失败，已保留底图`);
      });
      return true;
    } catch (e) {
      reportIssue(`${item.name}初始化失败，已保留底图`);
      console.warn(`[map] ${item.name} 初始化异常`, e);
      return false;
    }
  }

  /** 目录服务图层开关：两种底图档位均可叠加，不随底图切换隐藏 */
  function setCatalogVisible(id: string, on: boolean) {
    if (id === TOWNSHIP_LAYER?.id || id === COMMUNITY_LAYER?.id) {
      catalogEnabled.value = { ...catalogEnabled.value, [id]: on };
      return;
    }
    const item = CATALOG_LAYERS.find(layer => layer.id === id);
    if (!item) return setAdministrativeVisible(id, on);
    if (on && !ensureCatalogLayer(item)) return;
    catalogEnabled.value = { ...catalogEnabled.value, [id]: on };
    syncCatalogVisibility();
    if (on) raiseTopLayers();
    plateau?.refresh();
    v?.scene.requestRender();
  }

  /** 切换前探测矢量瓦片连通性，避免切过去整屏空白 */
  async function probeVectorTiles(): Promise<boolean> {
    const template = env.map.vector.tileUrl;
    if (!template) return false;
    const probe = template.replace('{z}', '1').replace('{y}', '0').replace('{x}', '0');
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 5000);
    try {
      await fetch(serviceUrl(probe), { mode: 'no-cors', signal: controller.signal });
      return true;
    } catch {
      return false;
    } finally {
      window.clearTimeout(timer);
    }
  }

  /** 矢量组首次使用时创建；失败返回 false，保持当前底图不变 */
  function ensureVectorGroup(): boolean {
    if (!v || v.isDestroyed() || !sdkRef) return false;
    if (groups.vector.length) return true;
    if (!env.map.vector.tileUrl) {
      reportIssue('矢量底图未配置（config.js 的 map.vectorTileUrl 为空），已保留影像底图');
      return false;
    }
    const sdk = sdkRef;
    let provider: MapImageryProvider;
    try {
      provider = createVector(sdk, v);
    } catch (e) {
      reportIssue('矢量底图初始化失败，已保留影像底图');
      console.warn('[map] 矢量底图初始化异常', e);
      return false;
    }
    const base = registerProvider('矢量底图', provider, '已保留影像底图', 'vector');
    if (!base) {
      reportIssue('矢量底图初始化失败，已保留影像底图');
      return false;
    }
    // 切换后瓦片连续失败：自动退回影像，避免整屏空白
    let failures = 0;
    provider.errorEvent?.addEventListener(() => {
      failures += 1;
      if (failures < 3 || mode.value !== 'vector') return;
      reportIssue('矢量底图瓦片加载失败，已自动切回影像底图');
      applyBasemodeToImagery();
    });
    if (env.map.vectorAnnotation.url) {
      addSafely('矢量注记', '已隐藏矢量注记', () => createVectorAnnotation(sdk), 'vector', true);
    }
    // 新组先隐藏，由 setMode 统一切换
    groups.vector.forEach(layer => { layer.show = false; });
    return true;
  }

  function applyBasemodeToImagery() {
    applyBasemapMode(groups, 'imagery');
    mode.value = 'imagery';
    syncXtVisibility();
    raiseTopLayers();
    v?.scene.requestRender();
  }

  /** 切换底图档位：只改显隐，不动相机 */
  async function setMode(next: BasemapMode) {
    if (!v || v.isDestroyed() || switching.value || next === mode.value) return;
    switching.value = true;
    try {
      if (next === 'vector') {
        if (!(await probeVectorTiles())) {
          reportIssue('矢量底图服务不可达（瓦片地址无法连接），已保留影像底图');
          return;
        }
        if (!ensureVectorGroup()) return;
      }
      applyBasemapMode(groups, next);
      mode.value = next;
      syncXtVisibility();
      raiseTopLayers();
      v.scene.requestRender();
    } finally {
      switching.value = false;
    }
  }

  onMounted(() => {
    const sdk = window.Cesium;
    if (!container.value || !sdk?.Map) {
      error.value = '地图引擎加载失败';
      return;
    }
    try {
      v = createViewer(sdk, container.value);
      viewer.value = v;
      sdkRef = sdk;
    } catch {
      error.value = '地图初始化失败';
      return;
    }

    // 默认图层与 cockpit 一致：仅全国影像 + 影像注记；仙桃 0.5m 不默认加载，矢量组懒加载
    v.imageryLayers.removeAll(true);
    // 全国影像：不可达时静默降级为地球底色，不再弹出可见提示
    addSafely('全国影像', '暂以地球底色作为底图', () => createHbImagery(sdk), 'imagery', false, true);
    // 影像注记（未配置服务地址时跳过）
    if (env.map.imageryAnnotation.url) {
      addSafely('影像注记', '已隐藏注记，仅显示影像', () => createImageryAnnotation(sdk), 'imagery', true);
    } else {
      reportIssue('影像注记未配置（config.js 的 map.imageryAnnotationUrl 为空），仅显示影像');
    }
    raiseTopLayers();

    resizeObserver = new ResizeObserver(() => v && !v.isDestroyed() && v.resize());
    resizeObserver.observe(container.value);

    // 接管滚轮：锚点优先取光标下的点位实体地理坐标，取不到再退回光标与椭球交点。
    // 这样悬停在点位图标上缩放时，锚点就是点位本身，点位在屏幕上严格不动；
    // 光标停在空白处则退化为原生「光标锚定」手感。deltaY<0 放大。
    const canvas = v.scene.canvas;
    const onWheel = (e: WheelEvent) => {
      if (!v || v.isDestroyed()) return;
      e.preventDefault();
      const step = Math.min(4, Math.max(0.2, Math.abs(e.deltaY) / 100)) || 1;
      const factor = e.deltaY < 0 ? 1 + 0.12 * step : 1 / (1 + 0.12 * step);

      // 舞台 #stage 用 transform:scale 适配大屏：事件坐标是缩放后的 CSS 像素，
      // 需按 rect/client 比例换算回 canvas 内部坐标，与 useBusinessLayers.bindClick 一致。
      const rect = canvas.getBoundingClientRect();
      const sx = rect.width ? canvas.clientWidth / rect.width : 1;
      const sy = rect.height ? canvas.clientHeight / rect.height : 1;
      const px = (e.clientX - rect.left) * sx;
      const py = (e.clientY - rect.top) * sy;

      // 找光标附近的业务点位作为锚点。
      // 不用 scene.pick：点位图标中心常被乡镇标签等其它 billboard 覆盖，
      // pick 只返回最上层对象，会取到标签坐标导致点位仍漂移。
      // 改为遍历点位实体、比较屏幕投影距离，取阈值内最近者。
      let anchor: unknown;
      let nearest = 26; // 命中半径（canvas 像素）
      for (const entity of v.entities.values) {
        if (!entity.billboard || !entity.position) continue;
        const id = String(entity.id || '');
        if (NON_POINT_ID.test(id)) continue;
        const pos = entity.position.getValue(v.clock.currentTime);
        if (!pos) continue;
        const win = sdk.SceneTransforms.worldToWindowCoordinates(v.scene, pos);
        if (!win) continue;
        // 用点位图标的底部尖角（世界锚点投影）到光标的距离；
        // 图标 BOTTOM 锚定，光标停在图标内时 y 在锚点上方约半个图标高，
        // 因此纵向额外放宽，避免光标在图标上半部时漏判。
        const dx = px - win.x;
        const dy = py - win.y;
        const d = Math.hypot(dx, Math.min(0, dy) * 0.45 + Math.max(0, dy));
        if (d < nearest) {
          nearest = d;
          anchor = pos;
        }
      }
      if (!anchor) {
        anchor = v.camera.pickEllipsoid(new sdk.Cartesian2(px, py), v.scene.globe.ellipsoid);
      }
      if (anchor) zoomAtAnchor(sdk, v, anchor, factor);
    };
    canvas.addEventListener('wheel', onWheel, { passive: false });
    cleanupFns.push(() => canvas.removeEventListener('wheel', onWheel));

    v.scene.requestRender();
  });

  onBeforeUnmount(() => {
    cleanupFns.forEach(fn => fn());
    resizeObserver?.disconnect();
    plateau?.destroy();
    plateau = undefined;
    if (v && !v.isDestroyed()) v.destroy();
    v = undefined;
    catalogLayers.clear();
    viewer.value = undefined;
  });

  /** 添加点位实体（经纬度） */
  function addPoint(opts: {
    id: string; name: string; lon: number; lat: number;
    image: string; width?: number; height?: number;
  }) {
    const sdk = window.Cesium;
    if (!v || v.isDestroyed() || !sdk) return;
    return v.entities.add({
      id: opts.id,
      name: opts.name,
      position: sdk.Cartesian3.fromDegrees(opts.lon, opts.lat, 2),
      billboard: {
        image: opts.image,
        width: opts.width ?? 28,
        height: opts.height ?? 28,
        heightReference: sdk.HeightReference.NONE,
        verticalOrigin: sdk.VerticalOrigin.BOTTOM,
        disableDepthTestDistance: 0,
      },
    });
  }

  /** 飞到指定经纬度（保持 -60° 倾角，目标点居中） */
  function flyTo(lon: number, lat: number, height = 8000) {
    const sdk = window.Cesium;
    if (!v || v.isDestroyed() || !sdk) return;
    flyToPoint(sdk, v, lon, lat, height);
  }

  /** 以当前视高为基准缩放 */
  function zoomBy(factor: number) {
    const sdk = window.Cesium;
    if (!v || v.isDestroyed() || !sdk) return;
    zoomByFactor(sdk, v, factor);
  }

  /** 复位到 cockpit 初始视点（113.4/30.19，pitch -60°，height 130000） */
  function resetView() {
    const sdk = window.Cesium;
    if (!v || v.isDestroyed() || !sdk) return;
    lookAtPoint(sdk, v, CENTER.lon, CENTER.lat, INITIAL_HEIGHT);
    v.scene.requestRender();
  }

  return {
    viewer, error, mode, switching, setMode, addPoint, flyTo, zoomBy, resetView,
    xtEnabled, setXtVisible, catalogEnabled, setCatalogVisible, applyBoundary, loadLocalBoundaryFallback,
    plateauEnabled: plateauVisible,
    setPlateauVisible(on: boolean) {
      plateauVisible.value = on;
      plateau?.refresh();
    },
  };
}
