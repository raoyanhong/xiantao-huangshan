/**
 * 地图相机视点：与 cockpit 完全一致。
 * 配置的经纬度是「观察目标」而非相机位置：先按目标反算 range，再用 lookAt + HeadingPitchRange
 * 摆到 -60° 倾角，使目标点始终落在屏幕中心。
 */

/** 初始倾角 / 复位倾角：-60°（与 cockpit 的 -Math.PI / 3 一致） */
export const MAP_PITCH = -Math.PI / 3;
/** 地球平均半径兜底值（WGS84 长半轴） */
const EARTH_RADIUS = 6378137;

/**
 * 由「目标点上方视高」反算 lookAt 的 range（公式取自 cockpit）。
 * 地球曲率使实际 range 略小于 height / sin(60°)。
 */
export function rangeForHeight(sdk: CesiumSdk, target: unknown, height: number): number {
  const radius = sdk.Cartesian3.magnitude(target) || EARTH_RADIUS;
  const radial = radius * Math.sin(-MAP_PITCH);
  const term = height * (2 * radius + height);
  return term / (Math.sqrt(radial * radial + term) + radial);
}

/** 立即把相机摆到目标点上方的倾斜视角（初始视点 / 复位） */
export function lookAtPoint(sdk: CesiumSdk, viewer: MapViewer, lon: number, lat: number, height: number) {
  const target = sdk.Cartesian3.fromDegrees(lon, lat, 0);
  viewer.camera.lookAt(target, new sdk.HeadingPitchRange(0, MAP_PITCH, rangeForHeight(sdk, target, height)));
  viewer.camera.lookAtTransform(sdk.Matrix4.IDENTITY);
}

/** 飞到目标点上方的倾斜视角，目标点保持居中（业务定位 / 区划定位） */
export function flyToPoint(sdk: CesiumSdk, viewer: MapViewer, lon: number, lat: number, height: number, duration = 1.2) {
  const target = sdk.Cartesian3.fromDegrees(lon, lat, 0);
  viewer.camera.flyToBoundingSphere(new sdk.BoundingSphere(target, 0), {
    offset: new sdk.HeadingPitchRange(0, MAP_PITCH, rangeForHeight(sdk, target, height)),
    duration,
  });
}

/**
 * 以屏幕中心的落点为锚点缩放，保持 -60° 倾角与目标居中。
 * duration=0.35 供 +/- 按钮使用（带过渡动画）；
 * duration=0 供滚轮使用——原生滚轮是即时连续缩放，用动画会在连续滚动时反复打断、产生跳变。
 */
export function zoomByFactor(sdk: CesiumSdk, viewer: MapViewer, factor: number, duration = 0.35) {
  const canvas = viewer.scene.canvas;
  const height = viewer.camera.positionCartographic.height;
  const next = Math.min(1200000, Math.max(600, height / factor));
  const center = new sdk.Cartesian2(canvas.clientWidth / 2, canvas.clientHeight / 2);
  const picked = viewer.camera.pickEllipsoid(center, viewer.scene.globe.ellipsoid);
  if (picked && sdk.Cartographic.fromCartesian(picked)) {
    if (duration <= 0) {
      // 即时缩放：用 lookAt 而非 flyTo(duration=0)。
      // flyTo(duration=0) 走 setView 不派发 moveEnd，气泡会脱锚；
      // lookAt + lookAtTransform(IDENTITY) 会在下一帧派发 moveEnd，与初始视角/resetView 一致。
      viewer.camera.lookAt(picked, new sdk.HeadingPitchRange(0, MAP_PITCH, rangeForHeight(sdk, picked, next)));
      viewer.camera.lookAtTransform(sdk.Matrix4.IDENTITY);
      viewer.scene.requestRender();
      return;
    }
    viewer.camera.flyToBoundingSphere(new sdk.BoundingSphere(picked, 0), {
      offset: new sdk.HeadingPitchRange(0, MAP_PITCH, rangeForHeight(sdk, picked, next)),
      duration,
    });
    return;
  }
  // 屏幕中心没有落点（朝天空）时退回按视高缩放
  viewer.camera.zoomIn(height - next);
}

/**
 * 以任意世界坐标锚点缩放，锚点在屏幕上的位置保持不变（光标锚定到点位）。
 *
 * Cesium 原生滚轮以「光标射线与椭球交点」为锚，而点位 entity 的地理锚点在图标底部
 * 尖角（verticalOrigin:BOTTOM）。光标停在图标中部时两者不重合，放大后点位就会在
 * 屏幕上漂移。这里直接把锚点换成点位实体的地理坐标，用 dolly 数学实现：
 *   newPos = anchor + (oldPos - anchor) / factor
 * 相机朝向（direction/up）不变，锚点投影因此严格不动。
 *
 * factor>1 放大（拉近），factor<1 缩小（拉远）。
 */
export function zoomAtAnchor(sdk: CesiumSdk, viewer: MapViewer, anchor: unknown, factor: number) {
  const C = sdk.Cartesian3;
  const cam = viewer.camera;
  const oldPos = cam.positionWC;
  // 本地定制版 Cesium 的 Cartesian3 数学方法必须传 result，不能省略
  // 相机到锚点的距离；太小则禁止继续放大，避免穿过锚点导致视角翻转
  const offset = C.subtract(oldPos, anchor, new C());
  const dist = C.magnitude(offset);
  const minDist = 60;
  const maxDist = 1600000;
  const targetDist = Math.min(maxDist, Math.max(minDist, dist / factor));
  const effectiveFactor = dist / targetDist;
  const scaled = C.multiplyByScalar(offset, 1 / effectiveFactor, new C());
  const newPos = C.add(anchor, scaled, new C());
  cam.setView({
    destination: newPos,
    orientation: { direction: cam.directionWC, up: cam.upWC },
  });
  viewer.scene.requestRender();
  // setView 不派发 moveEnd，需手动通知，否则依赖 moveEnd 重新投影的档案气泡会脱锚
  viewer.scene.camera.moveEnd.raiseEvent();
}
