/**
 * 企业详情视频监控点位。
 * 编号来自视频平台摄像头列表的 cameraIndexCode（国标编号与之一致）。
 * 其余企业未登记点位时不展示视频墙。
 */

export interface CompanyCamera {
  /** 监控点编号，用于 /api/v1/video/preview-url */
  code: string
  /** 面板显示名称 */
  name: string
}

export const COMPANY_CAMERAS: Record<string, CompanyCamera[]> = {
  // 湖北允泰坊食品有限公司
  'XT-JG-2026-001': [
    { code: '42010302031320003122', name: '允泰坊车间1' },
    { code: '42010302031320003114', name: '允泰坊车间2' },
  ],
  // 湖北同星食品有限公司
  'XT-JG-2026-005': [{ code: '42900401001320002273', name: '同星食品(加工)' }],
  // 湖北迎客源生物科技有限公司
  'XT-JG-2026-002': [{ code: '42900401001320002274', name: '迎客源(加工)' }],
}

export function companyCameras(companyId?: string): CompanyCamera[] {
  return companyId ? COMPANY_CAMERAS[companyId] ?? [] : []
}
