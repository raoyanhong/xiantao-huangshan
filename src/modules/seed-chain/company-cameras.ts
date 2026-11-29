/**
 * 繁育主体详情视频监控点位。
 * 编号来自视频平台摄像头列表的 cameraIndexCode（国标编号与之一致）。
 * 其余主体未登记点位时不展示视频墙，保留原「企业视频」演示源。
 */

import type { HlsCamera } from '@/types/video'

export const COMPANY_CAMERAS: Record<string, HlsCamera[]> = {
  // 仙桃市宏鑫育苗农民专业合作社
  'XT-ZM-2026-002': [
    { code: '42900401001320002275', name: '宏鑫育苗(苗种)' },
    { code: '42900401001320002276', name: '宏鑫育苗(塘口)' },
  ],
}

export function companyCameras(companyId?: string): HlsCamera[] {
  return companyId ? COMPANY_CAMERAS[companyId] ?? [] : []
}
