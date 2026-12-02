/**
 * 海康 H5player（JSPlugin）语音对讲封装。
 * - 运行时按需加载 public/h5player/h5player.min.js，未放置开发包时不阻塞页面渲染。
 * - 使用隐藏 DOM 容器初始化单实例 JSPlugin，独立于 HLS 视频播放，同一时间仅允许 1 路对讲。
 * - 含令牌的对讲 URL 不缓存、不打印到控制台。
 */
import { env } from '@/config/env'

interface HikJSPluginOptions {
  szId: string
  szBasePath: string
  iMaxSplit?: number
  iCurrentSplit?: number
  openDebug?: boolean
}

interface HikJSPluginInstance {
  JS_StartTalk?: (talkUrl: string) => Promise<unknown> | number | void
  JS_StopTalk?: () => Promise<unknown> | number | void
  JS_TalkSetVolume?: (volume: number) => Promise<unknown> | number | void
}

type HikJSPluginCtor = new (options: HikJSPluginOptions) => HikJSPluginInstance

declare global {
  interface Window {
    JSPlugin?: HikJSPluginCtor
  }
}

const HOST_ELEMENT_ID = 'hik-h5player-talk-host'

let loadPromise: Promise<HikJSPluginCtor> | null = null
let pluginInstance: HikJSPluginInstance | null = null

function resolveH5PlayerBasePath(): string {
  const prefix = env.baseUrl.endsWith('/') ? env.baseUrl : `${env.baseUrl}/`
  return `${prefix}h5player/`
}

/** 校验浏览器是否允许采集麦克风（HTTPS 或 localhost / 安全白名单） */
export function assertTalkSecureContext(): void {
  if (typeof window === 'undefined') return
  const hasMedia = Boolean(navigator.mediaDevices && typeof navigator.mediaDevices.getUserMedia === 'function')
  if (!window.isSecureContext || !hasMedia) {
    throw new Error(
      '当前 HTTP 页面无法调用麦克风，请改用 HTTPS 访问，或在 Chrome/Edge 地址栏 flags 中将本站加入安全白名单后重试',
    )
  }
}

/** 按需加载海康官方 H5player 开发包脚本 */
export function loadHikH5Player(): Promise<HikJSPluginCtor> {
  if (typeof window !== 'undefined' && typeof window.JSPlugin === 'function') {
    return Promise.resolve(window.JSPlugin)
  }
  if (loadPromise) return loadPromise

  const scriptSrc = `${resolveH5PlayerBasePath()}h5player.min.js`
  loadPromise = new Promise<HikJSPluginCtor>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>('script[data-hik-h5player="true"]')
    if (existing) {
      if (typeof window.JSPlugin === 'function') {
        resolve(window.JSPlugin)
        return
      }
      existing.remove()
    }

    const script = document.createElement('script')
    script.src = scriptSrc
    script.async = true
    script.dataset.hikH5player = 'true'
    script.onload = () => {
      if (typeof window.JSPlugin === 'function') {
        resolve(window.JSPlugin)
      } else {
        loadPromise = null
        reject(new Error('已加载 h5player.min.js，但未检测到 JSPlugin，请核对海康 H5player 开发包版本'))
      }
    }
    script.onerror = () => {
      loadPromise = null
      script.remove()
      reject(
        new Error(
          '未检测到海康 H5player 开发包，请将官方 H5视频播放器开发包（h5player.min.js 及配套文件）放入 public/h5player/ 目录',
        ),
      )
    }
    document.head.appendChild(script)
  })

  return loadPromise
}

function ensureHostElement(): HTMLElement {
  let host = document.getElementById(HOST_ELEMENT_ID)
  if (host) return host
  host = document.createElement('div')
  host.id = HOST_ELEMENT_ID
  host.setAttribute('aria-hidden', 'true')
  Object.assign(host.style, {
    position: 'fixed',
    left: '-9999px',
    top: '-9999px',
    width: '1px',
    height: '1px',
    overflow: 'hidden',
    opacity: '0',
    pointerEvents: 'none',
  })
  document.body.appendChild(host)
  return host
}

async function getPluginInstance(): Promise<HikJSPluginInstance> {
  const JSPlugin = await loadHikH5Player()
  if (pluginInstance) return pluginInstance
  ensureHostElement()
  pluginInstance = new JSPlugin({
    szId: HOST_ELEMENT_ID,
    szBasePath: resolveH5PlayerBasePath(),
    iMaxSplit: 1,
    iCurrentSplit: 1,
    openDebug: false,
  })
  return pluginInstance
}

function normalizeTalkError(error: unknown): string {
  if (error instanceof Error && error.message) return error.message
  if (typeof error === 'string' && error.trim()) return error.trim()
  if (typeof error === 'number') return `语音对讲启动失败（海康错误码：0x${error.toString(16)}）`
  if (error && typeof error === 'object') {
    const rec = error as Record<string, unknown>
    if (typeof rec.message === 'string' && rec.message.trim()) return rec.message.trim()
    if (typeof rec.code === 'number' || typeof rec.code === 'string') {
      return `语音对讲启动失败（错误码：${String(rec.code)}）`
    }
  }
  return '语音对讲启动失败，请检查麦克风权限与设备对讲通道'
}

/** 启动海康语音对讲 */
export async function startHikTalk(talkUrl: string): Promise<void> {
  assertTalkSecureContext()
  const instance = await getPluginInstance()
  if (typeof instance.JS_StartTalk !== 'function') {
    throw new Error('当前 H5player 版本不支持 JS_StartTalk 语音对讲接口')
  }
  try {
    const result = await Promise.resolve(instance.JS_StartTalk(talkUrl))
    if (typeof result === 'number' && result !== 0) {
      throw new Error(`语音对讲启动失败（海康错误码：0x${result.toString(16)}）`)
    }
  } catch (error) {
    throw new Error(normalizeTalkError(error))
  }
}

/** 停止当前海康语音对讲 */
export async function stopHikTalk(): Promise<void> {
  if (!pluginInstance || typeof pluginInstance.JS_StopTalk !== 'function') return
  try {
    await Promise.resolve(pluginInstance.JS_StopTalk())
  } catch {
    // 停止阶段忽略已断开的异常，保证前端状态可正常复位
  }
}
