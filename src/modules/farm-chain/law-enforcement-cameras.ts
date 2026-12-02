/**
 * 物联感知-执法记录仪视频点位。
 * 编号来自视频平台摄像头列表的 cameraIndexCode（见 2026-11-24 现场截图），
 * 取流方式与加工企业视频一致：/api/v1/video/preview-url → HLS。
 */
import type { HlsCamera } from '@/types/video'

export const LAW_ENFORCEMENT_CAMERAS: HlsCamera[] = [
  // { code: '42900400981317433001', name: 'jwd' },
  { code: '42900400981317942001', name: 'jwd' },
  { code: '42900400981317433000', name: 'camera_digital_33' },
]
