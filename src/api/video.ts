/**
 * 视频监控取流接口。
 * AK/SK 由服务端签名，前端只申请一次性 HLS 地址；地址含令牌，不缓存、不打印。
 * 接口定义见《视频接口文档》：GET /api/v1/video/preview-url。
 */

import { env } from '@/config/env'

const TIMEOUT_MS = 20_000

export class VideoApiError extends Error {
  status: number
  requestId?: string | null

  constructor(message: string, status: number, requestId?: string | null) {
    super(requestId ? `${message}（请求编号：${requestId}）` : message)
    this.name = 'VideoApiError'
    this.status = status
    this.requestId = requestId
  }
}

function endpoint(path = '/api/v1/video/preview-url'): string {
  const base = (env.video.baseUrl || window.location.origin).replace(/\/+$/, '')
  return `${base}${path}`
}

async function requestPreview(code: string, signal?: AbortSignal): Promise<string> {
  const url = new URL(endpoint())
  url.searchParams.set('cameraIndexCode', code)
  url.searchParams.set('domainId', '1')
  url.searchParams.set('protocol', 'hls')
  url.searchParams.set('streamType', '0')
  url.searchParams.set('transmode', '1')

  const controller = new AbortController()
  const abort = () => controller.abort()
  signal?.addEventListener('abort', abort, { once: true })
  let timedOut = false
  const timer = setTimeout(() => {
    timedOut = true
    controller.abort()
  }, TIMEOUT_MS)

  try {
    const response = await fetch(url, { method: 'GET', cache: 'no-store', signal: controller.signal })
    let body: Record<string, unknown> | null = null
    try {
      body = (await response.json()) as Record<string, unknown>
    } catch {
      throw new VideoApiError('视频接口未返回有效数据', response.status, response.headers.get('X-Request-Id'))
    }
    const requestId =
      typeof body?.requestId === 'string' ? body.requestId : response.headers.get('X-Request-Id')
    const data = body?.data
    if (!response.ok || body?.code !== 0 || !data || typeof data !== 'object') {
      const message = typeof body?.message === 'string' ? body.message : '视频接口请求失败'
      throw new VideoApiError(message, response.status, requestId)
    }
    const streamUrl = (data as Record<string, unknown>).url
    if (typeof streamUrl !== 'string' || !streamUrl.trim()) {
      throw new VideoApiError('视频服务未返回播放地址', response.status, requestId)
    }
    return streamUrl
  } catch (error) {
    if (signal?.aborted) throw error
    if (timedOut) throw new VideoApiError('视频接口等待超时，请稍后重试', 0)
    throw error
  } finally {
    clearTimeout(timer)
    signal?.removeEventListener('abort', abort)
  }
}

/** 取 HLS 播放地址；现场偶发 502，自动重试一次 */
export async function fetchCameraPreview(cameraIndexCode: string, signal?: AbortSignal): Promise<string> {
  const code = cameraIndexCode.trim()
  if (!code || code.length > 200 || /[\u0000-\u001f\u007f]/.test(code)) {
    throw new VideoApiError('监控点编号无效，无法预览', 0)
  }
  try {
    return await requestPreview(code, signal)
  } catch (error) {
    if (signal?.aborted) throw error
    if (!(error instanceof VideoApiError) || ![502, 503].includes(error.status)) throw error
    await new Promise(resolve => setTimeout(resolve, 400))
    if (signal?.aborted) throw error
    return requestPreview(code, signal)
  }
}

export type TalkProtocol = 'rtsp' | 'ws' | 'wss'

export interface TalkUrlOptions {
  domainId?: string
  protocol?: TalkProtocol
  transmode?: 0 | 1
  expand?: string
  eurlExpand?: string
  signal?: AbortSignal
}

const TALK_TIMEOUT_MS = 25_000

/**
 * 获取执法仪/监控点语音对讲地址（POST /api/v1/video/talk-url）。
 * 接口定义见《语音对讲 URL 接口：前端对接说明》；返回含令牌 URL，不缓存、不打印。
 */
export async function fetchCameraTalkUrl(
  cameraIndexCode: string,
  options: TalkUrlOptions = {},
): Promise<string> {
  const code = cameraIndexCode.trim()
  if (!code || code.length > 200 || /[\u0000-\u001f\u007f]/.test(code)) {
    throw new VideoApiError('监控点编号无效，无法发起对讲', 0)
  }

  const protocol: TalkProtocol =
    options.protocol ?? (window.location.protocol === 'https:' ? 'wss' : 'ws')
  const payload: Record<string, string | number> = {
    cameraIndexCode: code,
    domainId: options.domainId?.trim() || '1',
    protocol,
    transmode: options.transmode ?? 1,
  }
  if (options.expand?.trim()) payload.expand = options.expand.trim()
  if (options.eurlExpand?.trim()) payload.eurlExpand = options.eurlExpand.trim()

  const controller = new AbortController()
  const abort = () => controller.abort()
  options.signal?.addEventListener('abort', abort, { once: true })
  let timedOut = false
  const timer = setTimeout(() => {
    timedOut = true
    controller.abort()
  }, TALK_TIMEOUT_MS)

  try {
    const response = await fetch(endpoint('/api/v1/video/talk-url'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      cache: 'no-store',
      body: JSON.stringify(payload),
      signal: controller.signal,
    })

    const contentType = response.headers.get('Content-Type') || ''
    if (!contentType.includes('application/json')) {
      throw new VideoApiError(
        `对讲接口返回异常：HTTP ${response.status}`,
        response.status,
        response.headers.get('X-Request-Id'),
      )
    }

    let body: Record<string, unknown> | null = null
    try {
      body = (await response.json()) as Record<string, unknown>
    } catch {
      throw new VideoApiError('对讲接口未返回有效数据', response.status, response.headers.get('X-Request-Id'))
    }

    const requestId =
      typeof body?.requestId === 'string' ? body.requestId : response.headers.get('X-Request-Id')
    const data = body?.data
    if (!response.ok || body?.code !== 0 || !data || typeof data !== 'object') {
      const message = typeof body?.message === 'string' ? body.message : '获取对讲地址失败'
      throw new VideoApiError(message, response.status, requestId)
    }

    const talkUrl = (data as Record<string, unknown>).url
    if (typeof talkUrl !== 'string' || !talkUrl.trim()) {
      throw new VideoApiError('视频服务未返回有效对讲地址', response.status, requestId)
    }
    return talkUrl.trim()
  } catch (error) {
    if (options.signal?.aborted) throw error
    if (timedOut) throw new VideoApiError('对讲接口等待超时，请稍后重试', 0)
    if (error instanceof VideoApiError) throw error
    throw new VideoApiError(error instanceof Error ? error.message : '获取对讲地址失败', 0)
  } finally {
    clearTimeout(timer)
    options.signal?.removeEventListener('abort', abort)
  }
}
