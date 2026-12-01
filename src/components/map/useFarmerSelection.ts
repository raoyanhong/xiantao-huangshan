import { onBeforeUnmount, watch, type Ref } from 'vue';
import type { FarmerRecord } from '@/modules/farm-chain/types';
import { flyToPoint } from './cameraView';
import { createPinLabel, farmerPin, LABELS, PIN_SIZE_SMALL } from './designMarkers';
import { pondRingCentroid } from './pondGeometry';

type MapCoordinate = { lon: number; lat: number };

function hasPosition({ lon, lat }: MapCoordinate) {
  return Math.abs(lon) <= 180 && Math.abs(lat) <= 90 && (lon !== 0 || lat !== 0);
}

/** 当前户档专用数据源：通用业务图层重绘或图例筛选时不会修改这里的实体。 */
export function useFarmerSelection(viewer: Ref<MapViewer | undefined>) {
  let farmer: FarmerRecord | null = null;
  let showPonds = false;
  let source: MapCustomDataSource | undefined;

  function draw(fit = false): number | null {
    const map = viewer.value;
    const sdk = window.Cesium;
    source?.entities.removeAll();
    if (!map || map.isDestroyed() || !sdk) return null;
    map.scene.requestRender();
    if (!farmer) return null;
    if (!source) {
      const layer = new sdk.CustomDataSource('当前养殖户及关联塘口');
      source = layer;
      void Promise.resolve(map.dataSources.add(layer)).then(() => {
        if (!map.isDestroyed() && source !== layer) map.dataSources.remove(layer);
      });
    }
    const entities = source.entities;
    const owner = hasPosition(farmer) ? farmer : null;
    if (owner) {
      // 复用通用点的坐标与完整图标样式（包括不合格户标色），确保两个图层完全重合。
      const originalId = `farmer-hs:${owner.memberId}`;
      const original = map.entities.getById(originalId);
      const name = owner.name?.trim();
      entities.add({
        id: `current-farmer:${owner.id}`,
        position: original?.position ?? sdk.Cartesian3.fromDegrees(owner.lon, owner.lat, 2),
        billboard: original?.billboard ?? {
          image: farmerPin(owner.detectionStatus),
          width: PIN_SIZE_SMALL.width * LABELS.farmer.scale,
          height: PIN_SIZE_SMALL.height * LABELS.farmer.scale,
          heightReference: sdk.HeightReference.NONE,
          disableDepthTestDistance: 0,
        },
        label: name ? {
          ...createPinLabel(sdk, name, LABELS.farmer),
          // 普通点位存在时由它显示名称，避免同一户的两个标签叠绘。
          show: new sdk.CallbackProperty(() => !map.entities.getById(originalId), false),
        } : undefined,
      });
    }
    if (!showPonds) return null;

    const accent = sdk.Color.fromCssColorString('#42F5EA');
    const glow = new sdk.PolylineGlowMaterialProperty({ color: accent, glowPower: 0.22 });
    const started = performance.now();
    let west = owner?.lon ?? Infinity;
    let east = owner?.lon ?? -Infinity;
    let south = owner?.lat ?? Infinity;
    let north = owner?.lat ?? -Infinity;
    let count = 0;
    for (const pond of farmer.ponds ?? []) {
      if (!pond.polygons?.length) continue;
      let center: ReturnType<typeof pondRingCentroid> = null;
      for (const [index, [outer, ...holes]] of pond.polygons.entries()) {
        const id = `current-pond:${pond.id}:${index}`;
        const positions = sdk.Cartesian3.fromDegreesArray(outer.flat());
        entities.add({
          id,
          polygon: {
            hierarchy: new sdk.PolygonHierarchy(positions, holes.map(ring =>
              new sdk.PolygonHierarchy(sdk.Cartesian3.fromDegreesArray(ring.flat())),
            )),
            material: accent.withAlpha(0.48),
            outline: false,
            height: 1,
          },
          polyline: {
            positions: sdk.Cartesian3.fromDegreesArrayHeights(outer.flatMap(([lon, lat]) => [lon, lat, 2])),
            width: 2,
            material: accent,
            clampToGround: false,
          },
        });
        const centroid = pondRingCentroid(outer);
        if (centroid && (!center || centroid.area > center.area)) center = centroid;
        for (const [lon, lat] of outer) {
          west = Math.min(west, lon);
          east = Math.max(east, lon);
          south = Math.min(south, lat);
          north = Math.max(north, lat);
        }
      }
      count++;
      if (center) addPondLink(sdk, entities, pond.id, center, owner, glow, started);
    }
    if (fit && count) {
      const lat = (south + north) / 2;
      const width = (east - west) * 111320 * Math.cos(lat * Math.PI / 180);
      const height = (north - south) * 110540;
      // 为左右面板和左下角图例预留空间，避免边缘塘口或人员标记被遮住。
      flyToPoint(sdk, map, (west + east) / 2, lat, Math.max(1800, Math.max(width, height) * 2.4));
    }
    return count;
  }

  const stop = watch(viewer, (_, previous) => {
    if (source && previous && !previous.isDestroyed()) previous.dataSources.remove(source);
    source = undefined;
    draw(showPonds);
  });

  onBeforeUnmount(() => {
    stop();
    const map = viewer.value;
    if (source && map && !map.isDestroyed()) map.dataSources.remove(source);
    source = undefined;
  });

  return {
    select(target: FarmerRecord | null) {
      farmer = target;
      showPonds = false;
      draw();
    },
    isCurrent: (target: FarmerRecord) => farmer === target,
    showPonds() {
      showPonds = true;
      return draw(true);
    },
  };
}

/** 用 Cesium 发光线和沿弧移动的光点标明从人员到塘口的方向。 */
function addPondLink(
  sdk: CesiumSdk, entities: MapEntityCollection, id: string, center: MapCoordinate,
  owner: MapCoordinate | null, glow: unknown, started: number,
) {
  const white = sdk.Color.fromCssColorString('#E6FFFC');
  const teal = sdk.Color.fromCssColorString('#058D89');
  entities.add({
    id: `current-pond-center:${id}`,
    position: sdk.Cartesian3.fromDegrees(center.lon, center.lat, 3),
    point: { pixelSize: 8, color: white, outlineColor: teal, outlineWidth: 2 },
  });
  if (!owner) return;

  const deltaLon = center.lon - owner.lon;
  const deltaLat = center.lat - owner.lat;
  const distance = Math.hypot(deltaLon * Math.cos(owner.lat * Math.PI / 180), deltaLat) * 111000;
  if (distance < 1) return;
  const peak = Math.min(1400, Math.max(30, distance * 0.28));
  const sample = (t: number): [number, number, number] => [
    owner.lon + deltaLon * t,
    owner.lat + deltaLat * t,
    3 + 4 * peak * t * (1 - t),
  ];
  const steps = 32;
  const path = Array.from({ length: steps + 1 }, (_, index) => sample(index / steps));
  entities.add({
    id: `current-pond-arc:${id}`,
    polyline: {
      positions: sdk.Cartesian3.fromDegreesArrayHeights(path.flat()),
      width: 8,
      material: glow,
      clampToGround: false,
    },
  });
  const period = Math.min(5000, Math.max(2000, distance * 0.8));
  entities.add({
    id: `current-pond-pulse:${id}`,
    position: new sdk.CallbackPositionProperty(() => {
      const progress = ((performance.now() - started) % period) / period;
      return sdk.Cartesian3.fromDegrees(...sample(progress));
    }, false),
    point: { pixelSize: 6, color: white, outlineColor: teal, outlineWidth: 1 },
  });
}
