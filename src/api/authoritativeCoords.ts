/**
 * 权威点位坐标补齐。
 *
 * 六环节「种 / 加」的名录详情（法人、繁育量、介绍等）来自业务接口 / mock，
 * 但点位经纬度以测绘提供的 GeoJSON 为准 —— 后者坐标真实，前者仅为示意值。
 * 本模块在 API 出口处按「名称」把 GeoJSON 坐标覆盖回业务数据，使
 * 地图点位 / 名录定位 / 弹窗三处坐标天然一致，业务字段保持原样不动。
 *
 * 数据文件放在 public/data/（不参与打包，可由 config 热替换）：
 *   - xiantao-subject-points.geojson      繁育主体 11 点
 *   - xiantao-process-companies.geojson   加工企业 5 点
 *
 * 名称匹配容错：mock 里「湖北省宁通食品有限公司」与 GeoJSON「湖北宁通食品有限公司」
 * 差一个「省」字，故先精确匹配，再按归一化名称（去省/市/括号/空白）匹配。
 */
import { env } from '@/config/env'

export interface LonLat {
  lon: number
  lat: number
}

type CoordMap = Map<string, LonLat>

/** 同一文件只拉取一次；并发调用共享同一个 Promise */
const cache = new Map<string, Promise<CoordMap>>()

/** 归一化名称：全角括号转半角、去空白、去「省 / 市 / 自治区」等行政层级字眼 */
function normalizeName(name: string): string {
  return name
    .replace(/[（）]/g, (c) => (c === '（' ? '(' : ')'))
    .replace(/[\s·]/g, '')
    .replace(/省|市|壮族自治区|回族自治区|维吾尔自治区|自治区/g, '')
    .toLowerCase()
}

/** 读取一份 GeoJSON 点集，返回 原名称 / 归一化名称 → 坐标 的映射 */
async function loadCoords(file: string): Promise<CoordMap> {
  const cached = cache.get(file)
  if (cached) return cached

  const task = (async () => {
    const map: CoordMap = new Map()
    try {
      const res = await fetch(`${env.baseUrl}data/${file}`, { cache: 'no-cache' })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const geo = (await res.json()) as {
        features?: Array<{
          geometry?: { type?: string; coordinates?: number[] }
          properties?: { name?: string }
        }>
      }
      for (const f of geo.features ?? []) {
        const c = f.geometry?.coordinates
        const name = f.properties?.name?.trim()
        if (f.geometry?.type !== 'Point' || !name || !c || c.length < 2) continue
        if (!Number.isFinite(c[0]) || !Number.isFinite(c[1])) continue
        const coord = { lon: c[0]!, lat: c[1]! }
        map.set(name, coord)
        const key = normalizeName(name)
        if (!map.has(key)) map.set(key, coord)
      }
    } catch {
      // 权威坐标文件不可用时静默降级：保留业务数据原有坐标，不影响页面渲染
    }
    return map
  })()

  cache.set(file, task)
  return task
}

/**
 * 用权威 GeoJSON 坐标覆盖业务数据的 lon/lat。
 * 匹配不到（文件缺失 / 名称对不上）的条目保留原坐标。
 */
export async function applyAuthoritativeCoords<T extends { name: string; lon: number; lat: number }>(
  items: T[],
  file: string,
): Promise<T[]> {
  if (!items.length) return items
  const coords = await loadCoords(file)
  if (!coords.size) return items
  return items.map((item) => {
    const c = coords.get(item.name.trim()) ?? coords.get(normalizeName(item.name))
    return c ? { ...item, lon: c.lon, lat: c.lat } : item
  })
}

export const SUBJECT_COORD_FILE = 'xiantao-subject-points.geojson'
export const COMPANY_COORD_FILE = 'xiantao-process-companies.geojson'
