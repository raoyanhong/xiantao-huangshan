/**
 * 企业视频资源：来自 public/mock，按企业编号登记；未登记的企业不挂视频源。
 * 路径相对静态资源根目录，拼接时统一补 env.baseUrl 前缀。
 */
export const COMPANY_VIDEOS: Record<string, string> = {
  'XT-JG-2026-001': 'mock/process-yuntaifang.mp4',
}
