import type { BoundaryArea } from './administrativeDivisions'

export interface BasemapPlateau {
  refresh(): void
  destroy(): void
}

interface ScreenPoint { x: number; y: number }
/** 侧壁厚度按观察倾角计算，需要读取相机 pitch */
interface DisplayViewer extends MapViewer {
  camera: MapViewer['camera'] & { pitch: number }
}

/** 与 cockpit 一致：侧壁从上到下 #E9F6FB → #B7DBF6 → #87BDEE */
const WALL_COLORS = [[135, 189, 238], [183, 219, 246], [233, 246, 251]]
const CITY_COLOR = '#5EC8EF'
const CITY_WIDTH = 3

/**
 * 屏幕空间视觉台座：在地图画布上叠加不接收鼠标事件的 Canvas2D。
 * 每次视角变化把真实市界各外环、内环从 0 米位置投影到屏幕，保留孔洞，
 * 只在轮廓外向屏幕下方绘制渐变侧壁与阴影；区内影像、WFS、模型与点位仍由引擎绘制。
 * 不接管地形、影像或业务对象高程，不参与拾取与深度测试。
 */
export function createBasemapPlateau(
  sdk: CesiumSdk,
  map: MapViewer,
  areas: BoundaryArea[],
  options: { enabled(): boolean; thickness?: number },
): BasemapPlateau | undefined {
  const viewer = map as DisplayViewer
  const parent = viewer.scene.canvas.parentElement
  if (!areas.length || !parent) return
  const canvas = document.createElement('canvas')
  const drawingContext = canvas.getContext('2d')
  if (!drawingContext) return
  const context: CanvasRenderingContext2D = drawingContext
  canvas.setAttribute('aria-hidden', 'true')
  canvas.dataset.mapPlateau = 'visual'
  Object.assign(canvas.style, {
    position: 'absolute', inset: '0', width: '100%', height: '100%',
    pointerEvents: 'none', zIndex: '1',
  })
  parent.appendChild(canvas)
  const worldRings = areas.flatMap(area => [area.outer, ...area.inner].map(ring =>
    ring.map(([longitude, latitude]) => sdk.Cartesian3.fromDegrees(longitude!, latitude!, 0)),
  ))
  const maxThickness = Math.max(0, Math.min(80, options.thickness ?? 24))
  let disposed = false, dirty = true, previousView = ''

  function path(rings: ScreenPoint[][]) {
    const result = new Path2D()
    for (const ring of rings) {
      if (ring.length < 3) continue
      result.moveTo(ring[0]!.x, ring[0]!.y)
      for (let i = 1; i < ring.length; i++) result.lineTo(ring[i]!.x, ring[i]!.y)
      result.closePath()
    }
    return result
  }

  function draw() {
    if (disposed || viewer.isDestroyed()) return
    const width = viewer.scene.canvas.clientWidth, height = viewer.scene.canvas.clientHeight
    const ratio = Math.min(window.devicePixelRatio || 1, 2)
    const enabled = options.enabled()
    // 相机不动时不重复投影/绘制；兼顾视锥变化、容器大小、DPR 与业务开关
    const matrix = (values: { readonly [index: number]: number }) =>
      Array.from(values as ArrayLike<number>, n => n.toFixed(5)).join(',')
    const view = `${matrix(viewer.camera.viewMatrix)}/${matrix(viewer.camera.frustum.projectionMatrix)}/${width}/${height}/${ratio}/${enabled}`
    if (!dirty && view === previousView) return
    previousView = view
    dirty = false
    if (canvas.width !== Math.round(width * ratio) || canvas.height !== Math.round(height * ratio)) {
      canvas.width = Math.round(width * ratio)
      canvas.height = Math.round(height * ratio)
    }
    context.setTransform(ratio, 0, 0, ratio, 0, 0)
    context.clearRect(0, 0, width, height)
    if (!enabled || !width || !height) return
    const rings: ScreenPoint[][] = []
    for (const ring of worldRings) {
      const projected: ScreenPoint[] = []
      for (const point of ring) {
        const p = sdk.SceneTransforms.worldToWindowCoordinates(viewer.scene, point)
        // 越过地平线时不要把无效投影拉成覆盖全屏的面
        if (!p || !Number.isFinite(p.x + p.y) || Math.abs(p.x) > 1e7 || Math.abs(p.y) > 1e7) return
        projected.push(p)
      }
      rings.push(projected)
    }
    const top = path(rings), outside = new Path2D()
    outside.rect(0, 0, width, height)
    outside.addPath(top)
    // 视觉厚度单位为屏幕像素，正俯视时侧壁消失
    const thickness = maxThickness * Math.cos(Math.min(Math.PI / 2, Math.abs(viewer.camera.pitch)))
    context.save()
    context.clip(outside, 'evenodd')
    if (thickness > 0.5) {
      context.save()
      context.shadowColor = 'rgba(0,0,0,.65)'
      context.shadowBlur = 12
      context.shadowOffsetY = 5
      context.fillStyle = 'rgba(0,0,0,.35)'
      context.translate(0, thickness + 3)
      context.fill(top, 'evenodd')
      context.restore()
      const steps = Math.ceil(thickness)
      for (let step = steps; step >= 1; step--) {
        const t = steps === 1 ? 1 : (steps - step) / (steps - 1)
        const half = t < 0.5 ? 0 : 1, mix = t < 0.5 ? t * 2 : t * 2 - 1
        const color = WALL_COLORS[half]!.map((channel, i) =>
          Math.round(channel + (WALL_COLORS[half + 1]![i]! - channel) * mix))
        context.fillStyle = `rgb(${color.join(',')})`
        context.save()
        context.translate(0, step * thickness / steps)
        context.fill(top, 'evenodd')
        context.restore()
      }
    }
    context.restore()
    context.strokeStyle = CITY_COLOR
    context.lineWidth = CITY_WIDTH
    context.lineJoin = 'round'
    context.stroke(top)
  }

  function refresh() {
    if (disposed || viewer.isDestroyed()) return
    dirty = true
    viewer.scene.requestRender()
  }

  const removeFrame = viewer.scene.postRender.addEventListener(draw)
  refresh()
  return {
    refresh,
    destroy() {
      if (disposed) return
      disposed = true
      removeFrame()
      canvas.remove()
    },
  }
}
