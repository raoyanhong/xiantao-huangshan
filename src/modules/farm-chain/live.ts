/**
 * 无人机实时直播源解析。
 * 地址统一来自运行时配置 config.js → video.uavLiveUrl，组件内不再出现硬编码地址。
 * 同时处理 HTTPS 页面播放 HTTP-FLV 的混合内容限制与同源反代前缀。
 */
import { env } from '@/config/env'

export interface LiveSource {
  /** 实际用于拉流的地址；为空表示当前环境不可播放 */
  url: string
  /** 非空表示不可播放的原因，直接展示给用户 */
  reason: string
}

function isAbsoluteUrl(url: string): boolean {
  return /^https?:\/\//i.test(url)
}

/** 取绝对地址的 path + query，用于拼接同源反代前缀 */
function toSameOriginPath(url: string): string {
  try {
    const parsed = new URL(url)
    return `${parsed.pathname}${parsed.search}`
  } catch {
    return url
  }
}

/** 从直播地址解析设备号（形如 /live/uav_1581F8HGX254M00A09SR.live.flv） */
export function liveDroneId(): string {
  const raw = env.video.uavLiveUrl.trim()
  const match = raw.match(/\/live\/([^/?#]+?)\.live\./i)
  return match ? match[1] : ''
}

export function resolveUavLiveSource(): LiveSource {
  const raw = env.video.uavLiveUrl.trim()
  if (!raw) {
    return { url: '', reason: '未配置无人机直播流地址，请检查 config.js 中的 video.uavLiveUrl' }
  }

  // 同源路径（如 /uav-live/live/xxx.flv）：直接使用，由部署侧反代
  if (!isAbsoluteUrl(raw)) {
    return { url: raw, reason: '' }
  }

  // 配置了同源反代前缀：始终走反代，可同时规避跨域与混合内容
  const proxy = env.video.uavLiveProxy.trim().replace(/\/+$/, '')
  if (proxy) {
    return { url: `${proxy}${toSameOriginPath(raw)}`, reason: '' }
  }

  // HTTPS 页面直连 HTTP 流会被浏览器拦截，提前给出明确提示，避免白屏
  if (window.location.protocol === 'https:' && raw.startsWith('http:')) {
    return {
      url: '',
      reason:
        '当前页面为 HTTPS，直播源为 HTTP-FLV，浏览器会拦截混合内容。请在 config.js 配置 video.uavLiveProxy 为同源 HTTPS 反代前缀，或改用 HTTPS 直播地址。',
    }
  }

  return { url: raw, reason: '' }
}
