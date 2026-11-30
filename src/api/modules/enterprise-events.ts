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

export function getEnterpriseCameras(enterpriseName: string) {
  return hsGet<EnterpriseCamera[]>(`${path}/cameras`, { enterpriseName, exact: true })
}
