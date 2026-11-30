import { onBeforeUnmount, shallowRef, watch, type Ref } from 'vue';
import { useRegionStore } from '@/stores/region';
import { useThemeStore } from '@/stores/theme';
import { env } from '@/config/env';
import { serviceUrl } from './mapProviders';
import { flyToPoint } from './cameraView';
import {
  buildTownshipUrl,
  divisionLabelText,
  parseAdministrativeDivisions,
  type AdministrativeDivision,
} from './administrativeDivisions';

/** 区划加载失败（多为政务内网不可达）时的提示文案 */
const LOAD_TIMEOUT = 12000;
/** 乡镇标签底图（与 cockpit 同一张 label.png） */
const LABEL_IMAGE = `${env.baseUrl}assets/label.png`;

export function useAdministrativeDivisions(
  viewer: Ref<MapViewer | undefined>,
  options: { labels?: Ref<boolean> } = {},
) {
  const divisions = shallowRef<AdministrativeDivision[]>([]);
  const error = shallowRef('');
  const region = useRegionStore();
  const theme = useThemeStore();

  let owner: MapViewer | undefined;
  const entities: unknown[] = [];
  const highlight: unknown[] = [];
  let controller: AbortController | undefined;
  let timer: number | undefined;

  function clear(list: unknown[]) {
    if (!owner || owner.isDestroyed()) {
      list.length = 0;
      return;
    }
    list.splice(0).forEach(entity => owner!.entities.remove(entity));
  }

  /** 乡镇界线与标签，样式全照 cockpit */
  function draw() {
    clear(entities);
    const v = owner;
    const sdk = window.Cesium;
    if (!v || v.isDestroyed() || !sdk) return;
    const dark = theme.mode === 'dark';
    const lineColor = sdk.Color.fromCssColorString(dark ? '#6eddf7' : '#1689bc');

    v.entities.suspendEvents();
    try {
      for (const division of divisions.value) {
        for (const [pi, rings] of division.polygons.entries()) {
          for (const [ri, ring] of rings.entries()) {
            entities.push(v.entities.add({
              id: `division-line:${division.code}:${pi}:${ri}`,
              name: `${division.name}界线`,
              polyline: {
                positions: sdk.Cartesian3.fromDegreesArray(ring.flatMap(point => point.slice(0, 2))),
                width: 3,
                material: lineColor,
                clampToGround: false,
                zIndex: 1,
              },
            }) as unknown);
          }
        }
        // 区划统计卡片开启时，用带指标的 HTML 卡片替代原生文字标签，避免重复
        if (options.labels && options.labels.value === false) continue;
        const text = divisionLabelText(division);
        entities.push(v.entities.add({
          id: `division-label:${division.code}`,
          name: division.name,
          position: sdk.Cartesian3.fromDegrees(division.center[0], division.center[1], 0),
          billboard: {
            image: LABEL_IMAGE,
            width: Math.max(60, Array.from(text).length * 14 + 26),
            height: 50,
            heightReference: sdk.HeightReference.NONE,
            disableDepthTestDistance: Number.POSITIVE_INFINITY,
          },
          label: {
            text,
            font: '600 18px',
            style: sdk.LabelStyle.FILL_AND_OUTLINE,
            fillColor: sdk.Color.fromCssColorString('#EAF6FF'),
            outlineColor: sdk.Color.fromCssColorString('#092642'),
            outlineWidth: 1,
            showBackground: false,
            backgroundColor: sdk.Color.fromCssColorString('rgba(9, 38, 66, 0.7)'),
            pixelOffset: new sdk.Cartesian2(0, -14),
            heightReference: sdk.HeightReference.NONE,
            disableDepthTestDistance: Number.POSITIVE_INFINITY,
          },
        }) as unknown);
      }
    } finally {
      v.entities.resumeEvents();
    }
    drawHighlight();
    v.scene.requestRender();
  }

  /** 选中区划的高亮面与加粗边线 */
  function drawHighlight() {
    clear(highlight);
    const v = owner;
    const sdk = window.Cesium;
    const selected = region.selected;
    if (!v || v.isDestroyed() || !sdk || !selected) return;
    const fill = sdk.Color.fromCssColorString(theme.mode === 'dark' ? '#00d4c4' : '#00a399');
    const line = sdk.Color.fromCssColorString(theme.mode === 'dark' ? '#7ff3e7' : '#007f78');
    v.entities.suspendEvents();
    try {
      for (const [pi, rings] of selected.polygons.entries()) {
        const outer = rings[0];
        if (!outer) continue;
        highlight.push(v.entities.add({
          id: `division-fill:${selected.code}:${pi}`,
          polygon: {
            hierarchy: new sdk.PolygonHierarchy(sdk.Cartesian3.fromDegreesArray(outer.flatMap(point => point.slice(0, 2)))),
            material: fill.withAlpha(theme.mode === 'dark' ? 0.22 : 0.14),
            outline: false,
          },
        }) as unknown);
        for (const [ri, ring] of rings.entries()) {
          highlight.push(v.entities.add({
            id: `division-focus:${selected.code}:${pi}:${ri}`,
            polyline: {
              positions: sdk.Cartesian3.fromDegreesArray(ring.flatMap(point => point.slice(0, 2))),
              width: 4,
              material: line,
              clampToGround: false,
              zIndex: 2,
            },
          }) as unknown);
        }
      }
    } finally {
      v.entities.resumeEvents();
    }
    v.scene.requestRender();
  }

  /** 按区划范围定位（保持 -60° 倾角，区划中心居中） */
  function focus(division: AdministrativeDivision) {
    const v = owner;
    const sdk = window.Cesium;
    if (!v || v.isDestroyed() || !sdk) return;
    const [west, south, east, north] = division.bbox;
    const span = Math.max(east - west, north - south);
    const height = Math.min(60000, Math.max(12000, span * 111000 * 1.5));
    flyToPoint(sdk, v, (west + east) / 2, (south + north) / 2, height, 1.1);
  }

  async function load(target: MapViewer) {
    controller?.abort();
    controller = new AbortController();
    const current = controller;
    timer = window.setTimeout(() => current.abort(), LOAD_TIMEOUT);
    try {
      const response = await fetch(buildTownshipUrl(serviceUrl(env.map.wfsUrl)), { signal: current.signal });
      if (!response.ok) throw new Error('区划服务请求失败');
      const data: unknown = await response.json();
      if (current.signal.aborted || target.isDestroyed()) return;
      divisions.value = [];
      divisions.value = parseAdministrativeDivisions(data);
      error.value = divisions.value.length ? '' : '乡镇街道区划暂无数据';
    } catch {
      if (!target.isDestroyed()) error.value = '乡镇街道区划未连通（需政务内网）';
    } finally {
      if (timer) window.clearTimeout(timer);
    }
  }

  watch(viewer, target => {
    owner = target;
    if (!target || target.isDestroyed()) return;
    draw();
    void load(target);
  }, { immediate: true });

  watch(() => [divisions.value, theme.mode], draw);
  watch(() => options.labels?.value, draw);
  watch(() => region.selected, selected => {
    drawHighlight();
    if (selected) focus(selected);
  });

  onBeforeUnmount(() => {
    controller?.abort();
    if (timer) window.clearTimeout(timer);
    clear(entities);
    clear(highlight);
  });

  return { divisions, error, focus };
}
