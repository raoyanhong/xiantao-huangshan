import { hsGet, type PageResult } from '@/api/hs-api'

export interface EnterpriseEvent {
  id: string
  enterpriseName: string
  title: string
  content?: string | null
  incidentTime?: string | null
  riskLv?: number | null
  eventStatus?: number | null
  locationName?: string | null
  picUrl?: string | null
  fileUrls?: string | null
}

interface EnterpriseCamera {
  cameraCode: string
  remark?: string | null
  isDel: number
}

const path = '/enterprise-events'

// 生产环境的摄像头映射按企业全称登记，精确匹配可避免查到其他企业的事件。
export function getEnterpriseEvents(enterpriseName: string, page: number, pageSize: number, keyword: string) {
  return hsGet<PageResult<EnterpriseEvent>>(path, { enterpriseName, exact: true, page, pageSize, keyword })
}

/**
 * 企业名称 → 摄像头编码映射。
 * 企业全称与视频平台登记名称可能有个别字差异，允许调用方按需关闭精确匹配。
 */
export function getEnterpriseCameras(enterpriseName: string, exact = true) {
  return hsGet<EnterpriseCamera[]>(`${path}/cameras`, { enterpriseName, exact })
}

/** 视频墙可直接消费的监控点位 */
export interface EnterpriseCameraOption {
  code: string
  name: string
}

/** 去掉行政区前缀与企业类型后缀，得到用于模糊查摄像头的核心词 */
function cameraCoreName(name: string) {
  const core = name
    .trim()
    .replace(/^(?:湖北省?)?仙桃市/, '')
    .replace(/(?:农民专业合作社|农业专业合作社|专业合作社|有限公司|家庭农场|养殖基地|繁育基地|基地|养殖户)$/, '')
    .trim()
  return core.length >= 2 ? core : ''
}

async function queryCameras(enterpriseName: string, exact: boolean) {
  try {
    return await getEnterpriseCameras(enterpriseName, exact)
  } catch {
    return []
  }
}

/**
 * 按企业名称查视频监控点位，供各专题复用。
 * 匹配顺序：全称精确 → 全称模糊 → 核心词模糊；查不到返回空数组，由调用方保留原有展示。
 */
export async function findEnterpriseCameras(enterpriseName?: string): Promise<EnterpriseCameraOption[]> {
  const name = enterpriseName?.trim()
  if (!name) return []

  let rows = await queryCameras(name, true)
  if (!rows.length) rows = await queryCameras(name, false)
  const core = cameraCoreName(name)
  if (!rows.length && core) rows = await queryCameras(core, false)

  const cameras: EnterpriseCameraOption[] = []
  const seen = new Set<string>()
  for (const row of rows) {
    const code = row.cameraCode?.trim()
    if (!code || row.isDel !== 0 || seen.has(code)) continue
    seen.add(code)
    cameras.push({
      code,
      name: row.remark?.trim() || (rows.length > 1 ? `${name} (${cameras.length + 1})` : name),
    })
  }
  return cameras
}
