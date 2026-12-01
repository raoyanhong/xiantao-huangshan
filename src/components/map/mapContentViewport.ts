type Coordinate = [number, number];

/** 扣除业务界面，并将 DOM 像素换回 Cesium 使用的画布局部像素。 */
export function getMapContentRect(canvas: HTMLCanvasElement) {
  const container = canvas.closest('#stage');
  const frame = canvas.getBoundingClientRect();
  if (!container || !frame.width || !frame.height) return;
  const stage = container;

  function visibleRects(selector: string) {
    return [...stage.querySelectorAll(selector)].map(element => element.getBoundingClientRect())
      .filter(rect => rect.width > 0 && rect.height > 0
        && rect.right > frame.left && rect.left < frame.right && rect.bottom > frame.top && rect.top < frame.bottom);
  }

  const left = Math.max(frame.left, ...visibleRects('#left-wing, #chain-panel-left, .cp-farm-left-col').map(rect => rect.right));
  const right = Math.min(frame.right, ...visibleRects('#right-wing, #chain-panel').map(rect => rect.left));
  const top = Math.max(frame.top, ...visibleRects('.navbar-header').map(rect => rect.bottom));
  const bottom = Math.min(frame.bottom, ...visibleRects('.dock-banner, .bottom-nav-item, .nav-arc-legacy').map(rect => rect.top));
  if (left >= right || top >= bottom) return;

  const scaleX = canvas.clientWidth / frame.width;
  const scaleY = canvas.clientHeight / frame.height;
  return {
    left: (left - frame.left) * scaleX,
    right: (right - frame.left) * scaleX,
    top: (top - frame.top) * scaleY,
    bottom: (bottom - frame.top) * scaleY,
  };
}

/** 将无遮挡画布窗口投到地面。 */
export function getMapContentViewport(map: MapViewer, sdk: CesiumSdk) {
  const rect = getMapContentRect(map.scene.canvas);
  if (!rect) return;
  const { left, right, top, bottom } = rect;

  function pick(x: number, y: number): Coordinate | undefined {
    const pixel = new sdk.Cartesian2(x, y);
    const world = map.camera.pickEllipsoid(pixel, map.scene.globe.ellipsoid);
    const point = world ? sdk.Cartographic.fromCartesian(world) : undefined;
    if (point) return [sdk.Math.toDegrees(point.longitude), sdk.Math.toDegrees(point.latitude)];
  }

  const corners = [pick(left, top), pick(right, top), pick(right, bottom), pick(left, bottom)];
  const center = pick((left + right) / 2, (top + bottom) / 2);
  if (!center || !corners.every(point => point !== undefined)) return;
  return { corners, center };
}
