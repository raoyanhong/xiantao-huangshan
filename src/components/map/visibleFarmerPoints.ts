import type { FarmerRecord } from '@/modules/farm-chain/types';
import { getMapContentRect } from './mapContentViewport';

/** 仅在镜头或无遮挡区域变化时，重新计算投影落在窗口内的养殖户。 */
export function watchVisibleFarmerPoints(
  viewer: MapViewer,
  sdk: CesiumSdk,
  farmers: FarmerRecord[],
  enabled: () => boolean,
  update: (visible: FarmerRecord[]) => void,
) {
  const positions = farmers.map(farmer => ({
    farmer,
    position: sdk.Cartesian3.fromDegrees(farmer.lon, farmer.lat, 2),
  }));
  const camera = viewer.camera;
  const matrices = new Float64Array(32).fill(NaN);
  let previous: ReturnType<typeof getMapContentRect>;

  function refresh(force = false) {
    if (!enabled()) {
      if (force) update([]);
      return;
    }
    const rect = getMapContentRect(viewer.scene.canvas);
    const view = camera.viewMatrix;
    const projection = camera.frustum.projectionMatrix;
    let changed = force || rect?.left !== previous?.left || rect?.right !== previous?.right
      || rect?.top !== previous?.top || rect?.bottom !== previous?.bottom;
    previous = rect;
    for (let i = 0; i < 16; i++) {
      changed ||= matrices[i] !== view[i] || matrices[i + 16] !== projection[i];
      matrices[i] = view[i]!;
      matrices[i + 16] = projection[i]!;
    }
    if (!changed) return;
    const visible: FarmerRecord[] = [];
    if (rect) {
      for (const { farmer, position } of positions) {
        const point = sdk.SceneTransforms.worldToWindowCoordinates(viewer.scene, position);
        if (point && point.x >= rect.left && point.x < rect.right && point.y >= rect.top && point.y < rect.bottom) {
          visible.push(farmer);
        }
      }
    }
    update(visible);
  }

  refresh(true);
  const stop = viewer.scene.postRender.addEventListener(() => refresh());
  return { refresh: () => refresh(true), stop };
}
