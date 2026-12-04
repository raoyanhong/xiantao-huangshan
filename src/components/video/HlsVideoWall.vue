<template>
  <div ref="root" class="cp-ev" :class="{ 'is-fs': isFullscreen, 'is-iot': iot, 'is-compact': compact }">
    <div v-if="showBar" class="cp-ev-bar" :class="{ 'no-title': !showTitle }">
      <span v-if="showTitle" class="cp-ev-title">{{ title }}</span>
      <div class="cp-ev-ops">
        <button
          v-for="item in options"
          :key="item"
          type="button"
          :class="{ on: layout === item }"
          @click="setLayout(item)"
        >{{ LAYOUT_LABEL[item] }}</button>
        <button v-if="showFullscreen" type="button" @click="toggleFullscreen">{{ isFullscreen ? '退出全屏' : '全屏' }}</button>
      </div>
    </div>

    <div class="cp-ev-grid" :class="`is-${layout}`">
      <div
        v-for="camera in visible"
        :key="camera.code"
        :ref="el => setTileEl(el, camera.code)"
        :data-camera-code="camera.code"
        class="cp-ev-tile"
        :class="{
          'is-focus-fallback': fallbackFocusCode === camera.code,
          'is-focus': focusedCode === camera.code || fallbackFocusCode === camera.code,
          'has-talk': compact && enableTalk,
        }"
      >
        <video
          :ref="el => setVideoEl(el, camera.code)"
          class="cp-ev-video"
          muted
          autoplay
          playsinline
          controlslist="nofullscreen"
          :controls="!compact || stateOf(camera.code).phase === 'playing'"
        />
        <div v-if="!compact" class="cp-ev-head">
          <span class="cp-ev-nm">
            <i class="cp-ev-dot" :class="stateOf(camera.code).phase" />
            {{ camera.name }}
          </span>
          <span class="cp-ev-st" :class="stateOf(camera.code).phase">{{ statusText(stateOf(camera.code)) }}</span>
          <button
            v-if="enableTalk"
            type="button"
            class="cp-ev-talk"
            :class="{
              on: talkingCode === camera.code && talkPhase === 'talking',
              busy: talkingCode === camera.code && talkPhase === 'connecting',
            }"
            :disabled="talkingCode === camera.code && talkPhase === 'connecting'"
            :aria-label="talkButtonTitle(camera)"
            :title="talkButtonTitle(camera)"
            @click.stop="toggleTalk(camera)"
          >
            <span v-if="talkingCode === camera.code && talkPhase === 'talking'" class="cp-ev-talk-wave" aria-hidden="true">
              <i /><i /><i />
            </span>
            <span v-else-if="talkingCode === camera.code && talkPhase === 'connecting'" class="cp-ev-talk-spin" aria-hidden="true" />
            <svg v-else class="cp-ev-talk-ico" viewBox="0 0 16 16" aria-hidden="true">
              <path
                d="M8 2.2a2.1 2.1 0 0 0-2.1 2.1v3.4a2.1 2.1 0 1 0 4.2 0V4.3A2.1 2.1 0 0 0 8 2.2Z"
                fill="none"
                stroke="currentColor"
                stroke-width="1.45"
              />
              <path
                d="M4.3 7.5a3.7 3.7 0 0 0 7.4 0M8 11.2v2.4M5.8 13.6h4.4"
                fill="none"
                stroke="currentColor"
                stroke-width="1.45"
                stroke-linecap="round"
              />
            </svg>
          </button>
          <button
            type="button"
            class="cp-ev-zoom"
            :title="focusedCode === camera.code ? '退出全屏' : '全屏显示该画面'"
            @click="focusCamera(camera)"
          >{{ focusedCode === camera.code ? '✕' : '⛶' }}</button>
        </div>
        <button
          v-if="compact && enableTalk"
          type="button"
          class="cp-ev-talk cp-ev-talk-float"
          :class="{
            on: talkingCode === camera.code && talkPhase === 'talking',
            busy: talkingCode === camera.code && talkPhase === 'connecting',
          }"
          :disabled="talkingCode === camera.code && talkPhase === 'connecting'"
          :aria-label="talkButtonTitle(camera)"
          :title="talkButtonTitle(camera)"
          @click.stop="toggleTalk(camera)"
        >
          <span v-if="talkingCode === camera.code && talkPhase === 'talking'" class="cp-ev-talk-wave" aria-hidden="true">
            <i /><i /><i />
          </span>
          <span v-else-if="talkingCode === camera.code && talkPhase === 'connecting'" class="cp-ev-talk-spin" aria-hidden="true" />
          <svg v-else class="cp-ev-talk-ico" viewBox="0 0 16 16" aria-hidden="true">
            <path
              d="M8 2.2a2.1 2.1 0 0 0-2.1 2.1v3.4a2.1 2.1 0 1 0 4.2 0V4.3A2.1 2.1 0 0 0 8 2.2Z"
              fill="none"
              stroke="currentColor"
              stroke-width="1.45"
            />
            <path
              d="M4.3 7.5a3.7 3.7 0 0 0 7.4 0M8 11.2v2.4M5.8 13.6h4.4"
              fill="none"
              stroke="currentColor"
              stroke-width="1.45"
              stroke-linecap="round"
            />
          </svg>
        </button>
        <button
          v-if="compact"
          type="button"
          class="cp-ev-zoom cp-ev-zoom-float"
          :title="focusedCode === camera.code ? '退出全屏' : '全屏显示该画面'"
          :aria-label="focusedCode === camera.code ? '退出全屏' : '全屏显示该画面'"
          @click.stop="focusCamera(camera)"
        >{{ focusedCode === camera.code ? '✕' : '⛶' }}</button>
        <div v-if="stateOf(camera.code).phase !== 'playing'" class="cp-ev-mask" role="status" :aria-label="maskText(stateOf(camera.code))">
          <span v-if="!compact || stateOf(camera.code).phase !== 'error'" class="cp-ev-mask-dot" :class="stateOf(camera.code).phase" />
          <span v-if="!compact" class="cp-ev-mask-text">{{ maskText(stateOf(camera.code)) }}</span>
          <button v-if="stateOf(camera.code).phase === 'error'" type="button" :title="maskText(stateOf(camera.code))" @click="retry(camera)">{{ compact ? '重试' : '重新连接' }}</button>
        </div>
        <span v-if="!compact" class="cp-ev-clock">{{ clock }}</span>
      </div>
    </div>

    <div v-if="!compact && layout === 1 && cameras.length > 1" class="cp-ev-pager">
      <button type="button" @click="step(-1)">‹</button>
      <span>{{ singleIndex + 1 }} / {{ cameras.length }}</span>
      <button type="button" @click="step(1)">›</button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import Hls from 'hls.js'
import hlsWorkerUrl from 'hls.js/dist/hls.worker.js?url'
import { fetchCameraPreview, fetchCameraTalkUrl } from '@/api/video'
import { assertTalkSecureContext, startHikTalk, stopHikTalk } from '@/utils/hikTalk'
import type { HlsCamera } from '@/types/video'

type Layout = 1 | 2 | 4
type Phase = 'idle' | 'loading' | 'playing' | 'error'
interface PlaybackState { phase: Phase; message: string }

const LAYOUT_LABEL: Record<Layout, string> = { 1: '单屏', 2: '双屏', 4: '四屏' }

const props = withDefaults(
  defineProps<{
    cameras: HlsCamera[]
    title?: string
    /** 外部受控布局；不传时组件内部维护 */
    layout?: Layout
    /** 可选布局；企业视频墙沿用单/双屏，物联感知可用四屏 */
    layouts?: Layout[]
    showBar?: boolean
    showTitle?: boolean
    showFullscreen?: boolean
    /** 物联感知模式：整体配色、状态与提示对齐无人机模块 */
    iot?: boolean
    /** 弹窗嵌入时由外层工具栏选择单屏通道。 */
    compact?: boolean
    singleCameraIndex?: number
    /** 自动布局：默认单屏；受控 layout 优先 */
    autoLayout?: boolean
    /** 是否启用海康语音对讲按钮（执法仪等支持对讲的设备） */
    enableTalk?: boolean
  }>(),
  {
    title: '视频监控',
    layout: undefined,
    layouts: () => [1, 2, 4],
    showBar: true,
    showTitle: true,
    showFullscreen: true,
    iot: false,
    autoLayout: false,
    enableTalk: false,
  },
)

interface WallSummary { phase: Phase; online: number; total: number }
const emit = defineEmits<{
  'update:layout': [value: Layout]
  summary: [value: WallSummary]
}>()

/** 自动布局默认单屏（企业详情不铺开双屏，用户可手动切换） */
const AUTO_LAYOUT: Layout = 1
const innerLayout = ref<Layout>(props.autoLayout && props.layout === undefined ? AUTO_LAYOUT : 2)
const layout = computed<Layout>({
  get: () => props.layout ?? innerLayout.value,
  set: value => {
    innerLayout.value = value
    emit('update:layout', value)
  },
})
const options = computed(() => props.layouts.filter(item => LAYOUT_LABEL[item]))
const singleIndex = ref(0)
const clock = ref('')
const root = ref<HTMLElement | null>(null)
const nativeFullscreen = ref(false)
const fallbackFullscreen = ref(false)
const isFullscreen = computed(() => nativeFullscreen.value || fallbackFullscreen.value)
const focusedCode = ref('')
const fallbackFocusCode = ref('')

const tileEls = new Map<string, HTMLElement>()
const videoEls = new Map<string, HTMLVideoElement>()
const players = new Map<string, () => void>()
const states = reactive<Record<string, PlaybackState>>({})

const visible = computed<HlsCamera[]>(() => {
  if (!props.cameras.length) return []
  if (layout.value === 1) {
    const index = props.singleCameraIndex ?? singleIndex.value
    return [props.cameras[Math.min(Math.max(0, index), props.cameras.length - 1)]]
  }
  return props.cameras
})

function stateOf(code: string): PlaybackState {
  return states[code] ?? { phase: 'idle', message: '待连接' }
}

function setState(code: string, phase: Phase, message: string) {
  states[code] = { phase, message }
}

function statusText(state: PlaybackState): string {
  return state.phase === 'playing' ? '在线' : state.phase === 'error' ? '异常' : '连接中'
}

/** 遮罩文案：与无人机一致用短句；编码 / HTTPS 等特殊原因保留具体信息 */
function maskText(state: PlaybackState): string {
  if (state.phase !== 'error') return state.message
  return /H\.265|HTTPS|不支持/.test(state.message) ? state.message : '视频流加载失败，请稍后重试'
}

/** 汇总状态供外层标题栏显示，保持与无人机页签同一套状态样式 */
const summary = computed<WallSummary>(() => {
  const phases = props.cameras.map(camera => stateOf(camera.code).phase)
  return {
    phase: phases.some(phase => phase === 'error')
      ? 'error'
      : phases.some(phase => phase === 'playing')
        ? 'playing'
        : 'loading',
    online: phases.filter(phase => phase === 'playing').length,
    total: phases.length,
  }
})
watch(summary, value => emit('summary', value), { immediate: true })

defineExpose({
  refreshAll() {
    for (const camera of props.cameras) retry(camera)
  },
  toggleFullscreen,
})

function pad(value: number): string {
  return String(value).padStart(2, '0')
}

function tickClock() {
  const now = new Date()
  clock.value = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`
}

let clockTimer: ReturnType<typeof setInterval> | undefined

function setVideoEl(el: unknown, code: string) {
  if (el instanceof HTMLVideoElement) {
    videoEls.set(code, el)
    return
  }
  videoEls.delete(code)
  players.get(code)?.()
  players.delete(code)
}

function setTileEl(el: unknown, code: string) {
  if (el instanceof HTMLElement) tileEls.set(code, el)
  else tileEls.delete(code)
}

/** 一路点位：申请 HLS 地址 → hls.js 播放；带令牌地址不落盘、不打印 */
function openCamera(camera: HlsCamera, video: HTMLVideoElement): () => void {
  const controller = new AbortController()
  let hls: Hls | undefined
  let disposed = false
  let firstFrameTimer: ReturnType<typeof setTimeout> | undefined

  const listeners: [string, EventListener][] = [
    ['playing', () => {
      if (disposed) return
      clearTimeout(firstFrameTimer)
      setState(camera.code, 'playing', '播放中')
    }],
    ['waiting', () => {
      if (!disposed) setState(camera.code, 'loading', '正在缓冲…')
    }],
    ['error', () => fail('视频加载或解码失败，请检查媒体网络与编码支持')],
    ['ended', () => {
      if (!disposed) setState(camera.code, 'loading', '播放已结束，可重试')
    }],
  ]

  function cleanup() {
    if (disposed) return
    disposed = true
    controller.abort()
    clearTimeout(firstFrameTimer)
    for (const [name, listener] of listeners) video.removeEventListener(name, listener)
    hls?.destroy()
    hls = undefined
    video.pause()
    video.removeAttribute('src')
    video.load()
  }

  function fail(message: string) {
    if (disposed) return
    cleanup()
    players.delete(camera.code)
    setState(camera.code, 'error', message)
  }

  for (const [name, listener] of listeners) video.addEventListener(name, listener)
  setState(camera.code, 'loading', '正在申请播放地址…')

  void (async () => {
    try {
      const url = await fetchCameraPreview(camera.code, controller.signal)
      if (disposed) return
      let media: URL
      try {
        media = new URL(url)
      } catch {
        throw new Error('视频服务返回的播放地址无效')
      }
      if (!['http:', 'https:'].includes(media.protocol)) {
        throw new Error('HLS 播放需要 HTTP 或 HTTPS 媒体地址')
      }
      if (window.location.protocol === 'https:' && media.protocol === 'http:') {
        throw new Error('HTTPS 页面无法播放 HTTP 媒体，请配置同源媒体反代')
      }

      // Safari 原生 HLS 可解码 H.265；Chrome/Edge 的 MSE 不支持该编码
      const nativeHls = /Safari/.test(navigator.userAgent) && !/Chrome|Chromium|Edg|Android/.test(navigator.userAgent)
      if (nativeHls && video.canPlayType('application/vnd.apple.mpegurl')) {
        video.src = url
        video.load()
      } else if (Hls.isSupported()) {
        // Worker 随构建产物发布，现场无需访问 CDN
        const player = new Hls({ enableWorker: true, workerPath: hlsWorkerUrl })
        hls = player
        player.on(Hls.Events.ERROR, (_event, data) => {
          if (!data.fatal || disposed || hls !== player) return
          if (
            data.type === Hls.ErrorTypes.MEDIA_ERROR &&
            (data.details === 'bufferAddCodecError' || data.details === 'bufferIncompatibleCodecsError')
          ) {
            fail('视频流为 H.265 编码，当前浏览器无法解码；请用 Safari 或平台 H.264 转码流')
            return
          }
          fail(
            data.type === Hls.ErrorTypes.NETWORK_ERROR
              ? 'HLS 媒体加载失败，请检查播放清单与设备是否开流'
              : data.type === Hls.ErrorTypes.MEDIA_ERROR
                ? 'HLS 视频解码失败，请检查编码与浏览器支持'
                : 'HLS 播放失败，可点击重试',
          )
        })
        player.loadSource(url)
        player.attachMedia(video)
      } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
        video.src = url
        video.load()
      } else {
        throw new Error('当前浏览器不支持 HLS 播放')
      }

      if (disposed) return
      setState(camera.code, 'loading', '已取得地址，正在加载画面…')
      firstFrameTimer = setTimeout(() => fail('尚未收到视频画面，请检查设备是否开流或点击重试'), 25_000)
      void video.play().catch(error => {
        if (disposed) return
        if (error instanceof DOMException && error.name === 'NotAllowedError') {
          clearTimeout(firstFrameTimer)
          setState(camera.code, 'loading', '请点击视频播放按钮')
        } else if (!(error instanceof DOMException && error.name === 'AbortError')) {
          fail('视频播放失败，可点击重试')
        }
      })
    } catch (error) {
      if (disposed || controller.signal.aborted) return
      fail(error instanceof Error ? error.message : '获取视频失败，请重试')
    }
  })()

  return cleanup
}

async function syncPlayers() {
  await nextTick()
  const active = new Set(visible.value.map(item => item.code))
  for (const [code, close] of players) {
    if (!active.has(code)) {
      close()
      players.delete(code)
    }
  }
  for (const camera of visible.value) {
    if (players.has(camera.code)) continue
    const element = videoEls.get(camera.code)
    if (!element) continue
    players.set(camera.code, openCamera(camera, element))
  }
}

function setLayout(value: Layout) {
  layout.value = value
}

/** 放大按钮：该路画面独占全屏 */
async function focusCamera(camera: HlsCamera) {
  if (!camera) return
  if (focusedCode.value === camera.code) {
    await exitFocus()
    return
  }
  const tile = tileEls.get(camera.code)
  if (!tile) return
  try {
    await tile.requestFullscreen()
  } catch {
    // 少数环境禁用原生全屏时退回 CSS 铺满
    fallbackFocusCode.value = camera.code
    focusedCode.value = camera.code
  }
}

async function exitFocus() {
  if (document.fullscreenElement) await document.exitFullscreen().catch(() => {})
  fallbackFocusCode.value = ''
  focusedCode.value = ''
}

function step(offset: number) {
  if (!props.cameras.length) return
  singleIndex.value = (singleIndex.value + offset + props.cameras.length) % props.cameras.length
}

function retry(camera: HlsCamera) {
  players.get(camera.code)?.()
  players.delete(camera.code)
  setState(camera.code, 'loading', '正在重新申请…')
  void syncPlayers()
}

function onFullscreenChange() {
  nativeFullscreen.value = document.fullscreenElement === root.value
  const element = document.fullscreenElement
  // 视频元素自身进入原生全屏时，对讲按钮作为兄弟节点会被浏览器隐藏。
  // 提升为格子全屏，保留对讲按钮等覆盖层。
  if (element instanceof HTMLVideoElement && root.value?.contains(element)) {
    const tile = element.closest<HTMLElement>('.cp-ev-tile')
    if (tile?.dataset.cameraCode) {
      void document.exitFullscreen()
        .then(() => tile.requestFullscreen())
        .catch(() => {})
      return
    }
  }
  const code = element instanceof HTMLElement ? element.dataset.cameraCode ?? '' : ''
  if (code) {
    fallbackFocusCode.value = ''
    focusedCode.value = code
  } else {
    focusedCode.value = fallbackFocusCode.value
  }
}

async function toggleFullscreen() {
  if (isFullscreen.value) {
    if (document.fullscreenElement === root.value) await document.exitFullscreen().catch(() => {})
    fallbackFullscreen.value = false
    return
  }
  try {
    await root.value?.requestFullscreen()
  } catch {
    fallbackFullscreen.value = true
  }
}

type TalkPhase = 'idle' | 'connecting' | 'talking'

const talkingCode = ref('')
const talkPhase = ref<TalkPhase>('idle')
const talkLastError = reactive<Record<string, string>>({})
let talkController: AbortController | null = null
const mutedBeforeTalk = new Map<string, boolean>()

function muteVideosForTalk() {
  mutedBeforeTalk.clear()
  for (const [code, video] of videoEls) {
    mutedBeforeTalk.set(code, video.muted)
    video.muted = true
  }
}

function restoreVideosAfterTalk() {
  for (const [code, wasMuted] of mutedBeforeTalk) {
    const video = videoEls.get(code)
    if (video) video.muted = wasMuted
  }
  mutedBeforeTalk.clear()
}

function talkButtonTitle(camera: HlsCamera): string {
  if (talkingCode.value === camera.code) {
    if (talkPhase.value === 'connecting') return `正在连接 ${camera.name} 语音对讲…`
    if (talkPhase.value === 'talking') return `正在与 ${camera.name} 语音对讲，点击结束`
  }
  if (talkLastError[camera.code]) {
    return `${camera.name} 语音对讲（上次失败：${talkLastError[camera.code]}）`
  }
  return `向 ${camera.name} 发起语音对讲`
}

async function stopTalk() {
  talkController?.abort()
  talkController = null
  talkingCode.value = ''
  talkPhase.value = 'idle'
  restoreVideosAfterTalk()
  await stopHikTalk()
}

async function toggleTalk(camera: HlsCamera) {
  if (talkingCode.value === camera.code && talkPhase.value === 'talking') {
    await stopTalk()
    return
  }
  if (talkPhase.value !== 'idle') {
    await stopTalk()
  }

  delete talkLastError[camera.code]
  try {
    assertTalkSecureContext()
  } catch (error) {
    const msg = error instanceof Error ? error.message : '当前页面无法调用麦克风'
    talkLastError[camera.code] = msg
    console.warn('[hik-talk]', msg)
    return
  }

  const controller = new AbortController()
  talkController = controller
  talkingCode.value = camera.code
  talkPhase.value = 'connecting'

  try {
    const talkUrl = await fetchCameraTalkUrl(camera.code, { signal: controller.signal })
    if (controller.signal.aborted) return
    muteVideosForTalk()
    await startHikTalk(talkUrl)
    if (controller.signal.aborted) {
      await stopHikTalk()
      restoreVideosAfterTalk()
      return
    }
    talkPhase.value = 'talking'
  } catch (error) {
    if (controller.signal.aborted) return
    talkingCode.value = ''
    talkPhase.value = 'idle'
    restoreVideosAfterTalk()
    const msg = error instanceof Error ? error.message : '语音对讲启动失败'
    talkLastError[camera.code] = msg
    console.warn('[hik-talk]', msg)
  } finally {
    if (talkController === controller) talkController = null
  }
}

watch(visible, () => {
  if (talkingCode.value && !visible.value.some(item => item.code === talkingCode.value)) {
    void stopTalk()
  }
  void syncPlayers()
})
watch(() => props.cameras, syncPlayers)
/** 切换企业时布局回到默认单屏（自动模式、非受控）；同企业内手动切换不覆盖 */
watch(
  () => props.cameras,
  () => {
    if (props.autoLayout && props.layout === undefined) innerLayout.value = AUTO_LAYOUT
  },
)

onMounted(() => {
  if (!props.compact) {
    tickClock()
    clockTimer = setInterval(tickClock, 1000)
  }
  document.addEventListener('fullscreenchange', onFullscreenChange)
  void syncPlayers()
})

onBeforeUnmount(() => {
  clearInterval(clockTimer)
  void stopTalk()
  document.removeEventListener('fullscreenchange', onFullscreenChange)
  for (const close of players.values()) close()
  players.clear()
  videoEls.clear()
})
</script>

<style scoped>
.cp-ev {
  --ev-bg: #EAF6FF;
  --ev-line: #8FC7E866;
  --ev-ink: #345C82;
  --ev-ink-soft: #5B86AD;
  --ev-btn-bg: #FFFFFFcc;
  --ev-btn-ink: #345C82;
  --ev-head: linear-gradient(#EAF6FFee, #EAF6FF00);
  --ev-mask-bg: #EAF6FFe8;
  --ev-clock-shadow: 0 1px 2px #fff;
  --ev-st-idle: #B57B0A;
  --ev-st-online: #16855A;
  --ev-st-error: #D94A3D;
  position: relative;
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  gap: 5px;
  min-height: 0;
}
.cp-ev.is-fs {
  position: fixed;
  inset: 0;
  z-index: 3000;
  padding: 12px;
  background: var(--ev-bg);
}
.cp-ev-bar {
  display: flex;
  flex: none;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}
.cp-ev-bar.no-title {
  justify-content: flex-end;
}
.cp-ev-title {
  font-size: 13px;
  font-weight: 700;
  color: var(--brand);
}
.cp-ev-ops {
  display: flex;
  gap: 5px;
}
.cp-ev-ops button,
.cp-ev-pager button {
  padding: 0 8px;
  border: 1px solid #DCEEFFC7;
  border-radius: 4px;
  background: var(--ev-btn-bg);
  color: var(--ev-btn-ink);
  font-size: 14px;
  line-height: 22px;
  cursor: pointer;
}
.cp-ev-ops button.on {
  border-color: #2371F7;
  background: #2371F7;
  color: #fff;
}
.cp-ev-grid {
  display: grid;
  flex: 1 1 auto;
  gap: 6px;
  min-height: 0;
}
.cp-ev-grid.is-1 {
  grid-template-columns: minmax(0, 1fr);
}
.cp-ev-grid.is-2 {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}
.cp-ev-grid.is-4 {
  grid-template-columns: repeat(2, minmax(0, 1fr));
  grid-template-rows: repeat(2, minmax(0, 1fr));
}
.cp-ev-tile {
  position: relative;
  min-height: 0;
  overflow: hidden;
  border: 1px solid var(--ev-line);
  border-radius: 6px;
  background: var(--ev-bg);
}
.cp-ev-tile.is-focus-fallback {
  position: fixed;
  inset: 0;
  z-index: 3001;
  border: 0;
  border-radius: 0;
}
.cp-ev-video {
  display: block;
  width: 100%;
  height: 100%;
  background: var(--ev-bg);
  object-fit: contain;
}
.cp-ev-head {
  position: absolute;
  top: 0;
  right: 0;
  left: 0;
  display: flex;
  align-items: center;
  gap: 5px;
  padding: 3px 5px;
  background: var(--ev-head);
  color: var(--ev-ink);
  font-size: 14px;
  pointer-events: none;
}
.cp-ev-nm {
  display: inline-flex;
  overflow: hidden;
  align-items: center;
  gap: 5px;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.cp-ev-dot {
  flex: none;
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #F5C451;
}
.cp-ev-dot.playing {
  background: #43D28C;
  box-shadow: 0 0 5px #43D28C;
}
.cp-ev-dot.error {
  background: #FF6B6B;
}
.cp-ev-st {
  margin-left: auto;
  color: var(--ev-st-idle);
}
.cp-ev-st.playing {
  color: var(--ev-st-online);
}
.cp-ev-st.error {
  color: var(--ev-st-error);
}
.cp-ev-zoom {
  flex: none;
  padding: 0 2px;
  border: 0;
  background: transparent;
  color: var(--ev-ink);
  font-size: 14px;
  line-height: 14px;
  cursor: pointer;
  pointer-events: auto;
}
.cp-ev-mask {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 10px;
  background: var(--ev-mask-bg);
  color: var(--ev-ink);
  font-size: 11px;
  text-align: center;
}
.cp-ev-mask-dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: #8FBEE4;
  flex: none;
}
.cp-ev-mask-dot.loading {
  background: #4FB0FF;
  animation: cp-ev-pulse 1.2s ease-in-out infinite;
}
.cp-ev-mask-dot.error {
  background: #FF7A6B;
}
@keyframes cp-ev-pulse {
  0%, 100% { opacity: .35; transform: scale(.85); }
  50% { opacity: 1; transform: scale(1); }
}
.cp-ev-mask-text {
  margin: 0;
  max-width: 92%;
  font-size: 11.5px;
  line-height: 17px;
}
/* 与无人机「重新连接」同款：小尺寸、深蓝渐变、描边、无圆角 */
.cp-ev-mask button {
  padding: 2px 12px;
  border: 1px solid #3E7FB8;
  background: linear-gradient(#2E86D8, #0A4F8A);
  color: #fff;
  font-size: 11.5px;
  line-height: 18px;
  cursor: pointer;
}
.cp-ev-mask button:hover {
  border-color: #4FA8E8;
  background: linear-gradient(#3E96E8, #0B5A96);
}
/* 物联感知：画面底色 / 头部 / 提示层对齐无人机模块，切页签不跳风格 */
.cp-ev.is-iot {
  --ev-bg: #04182C;
  --ev-head: #062A4AB3;
  --ev-mask-bg: linear-gradient(#0B2E57F2, #082646F7);
  --ev-ink: #D8ECFF;
  --ev-ink-soft: #EAF7FF;
  --ev-btn-bg: #0A2A52cc;
  --ev-btn-ink: #8FBEE4;
  --ev-clock-shadow: 0 1px 2px #000;
  --ev-st-idle: #F5C451;
  --ev-st-online: #43D28C;
  --ev-st-error: #FF8A8A;
}
.cp-ev.is-iot .cp-ev-grid {
  gap: 4px;
  padding: 0;
}
.cp-ev.is-iot .cp-ev-tile {
  border: 1px solid #8FC7E8B3;
  border-radius: 0;
  background: #04182C;
}
.cp-ev.is-iot .cp-ev-video {
  background: #04182C;
}
.cp-ev.is-iot .cp-ev-head {
  padding: 2px 5px;
  background: #062A4AB3;
  font-size: 11.5px;
}
.cp-ev.is-iot .cp-ev-st {
  padding: 0 4px;
  background: #062A4AB3;
  font-size: 10.5px;
  line-height: 14px;
}
.cp-ev.is-iot .cp-ev-zoom {
  padding: 0 4px;
  border: 1px solid #3E7FB8;
  background: #0A2A52cc;
  color: #8FBEE4;
  font-size: 11px;
}
.cp-ev.is-iot .cp-ev-mask {
  gap: 6px;
  background: linear-gradient(#0B2E57F2, #082646F7);
  color: #D8ECFF;
}
.cp-ev.is-iot .cp-ev-clock {
  color: #EAF7FF;
}
.cp-ev-clock {
  position: absolute;
  right: 5px;
  bottom: 3px;
  color: var(--ev-ink-soft);
  font-size: 10px;
  text-shadow: var(--ev-clock-shadow);
  pointer-events: none;
}
.cp-ev-pager {
  position: absolute;
  bottom: 3px;
  left: 50%;
  z-index: 2;
  display: flex;
  align-items: center;
  gap: 6px;
  transform: translateX(-50%);
  color: var(--ev-ink);
  font-size: 11px;
}
.cp-ev-pager button {
  padding: 0 5px;
  background: var(--ev-btn-bg);
  color: var(--ev-ink);
}
.cp-ev.is-compact .cp-ev-grid {
  gap: 6px;
}
.cp-ev.is-compact .cp-ev-tile {
  border-color: var(--media-line);
  border-radius: 4px;
}
.cp-ev.is-compact .cp-ev-mask {
  background: var(--media-idle);
  color: var(--media-ink);
}
.cp-ev.is-compact .cp-ev-mask button {
  border-color: var(--media-line);
  border-radius: 4px;
  background: var(--media-control);
  color: var(--media-ink);
}
.cp-ev-talk {
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 22px;
  height: 22px;
  padding: 0;
  border: 1px solid #3E7FB8;
  border-radius: 50%;
  background: rgba(10, 42, 82, .8);
  color: #D8ECFF;
  cursor: pointer;
  pointer-events: auto;
  transition: background-color .18s ease, border-color .18s ease, color .18s ease, box-shadow .18s ease, transform .18s ease;
}
.cp-ev-talk-ico {
  flex: none;
  width: 13px;
  height: 13px;
}
.cp-ev-talk:hover:not(:disabled) {
  border-color: #63B5FF;
  background: rgba(20, 73, 133, .92);
}
.cp-ev-talk:disabled {
  cursor: wait;
}
.cp-ev-talk.on {
  border-color: #4DA3FF;
  background: linear-gradient(135deg, #2D8CFF, #1B63E6);
  color: #fff;
  box-shadow: 0 0 0 3px rgba(45, 140, 255, .28);
}
.cp-ev-talk-spin {
  width: 11px;
  height: 11px;
  border: 1.6px solid currentColor;
  border-top-color: transparent;
  border-radius: 50%;
  animation: cp-ev-spin .75s linear infinite;
}
.cp-ev-talk-wave {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 2px;
  height: 12px;
}
.cp-ev-talk-wave i {
  display: block;
  width: 2px;
  height: 5px;
  border-radius: 2px;
  background: currentColor;
  animation: cp-ev-wave .9s ease-in-out infinite;
}
.cp-ev-talk-wave i:nth-child(2) {
  height: 10px;
  animation-delay: .15s;
}
.cp-ev-talk-wave i:nth-child(3) {
  height: 7px;
  animation-delay: .3s;
}
@keyframes cp-ev-spin {
  to { transform: rotate(360deg); }
}
@keyframes cp-ev-wave {
  0%, 100% { transform: scaleY(.45); opacity: .75; }
  50% { transform: scaleY(1); opacity: 1; }
}
/* 处置事件弹窗（compact 浅色系）：极简 AI 圆形图标按钮 */
.cp-ev.is-compact .cp-ev-talk-float {
  position: absolute;
  top: 7px;
  right: 7px;
  z-index: 3;
  width: 26px;
  height: 26px;
  border: 1px solid rgba(169, 210, 241, .9);
  border-radius: 50%;
  background: rgba(244, 250, 255, .86);
  color: var(--media-ink, #164387);
  box-shadow: 0 2px 6px rgba(22, 67, 135, .14);
  backdrop-filter: blur(6px);
}
.cp-ev.is-compact .cp-ev-talk-float:hover:not(:disabled) {
  border-color: #72b0f5;
  background: #fff;
  color: #2371f7;
  transform: scale(1.04);
}
.cp-ev.is-compact .cp-ev-talk-float.on {
  border-color: #2371f7;
  background: linear-gradient(135deg, #3b8bff, #1f64eb);
  color: #fff;
  box-shadow: 0 0 0 3px rgba(35, 113, 247, .22), 0 2px 8px rgba(31, 100, 235, .32);
}
.cp-ev.is-compact .cp-ev-talk-float.on:hover:not(:disabled) {
  border-color: #1a5cd9;
  background: linear-gradient(135deg, #2d7ef5, #1754cc);
  color: #fff;
}
/* 弹窗紧凑模式：格子全屏入口，确保全屏后对讲按钮仍留在画面内 */
.cp-ev.is-compact .cp-ev-zoom-float {
  position: absolute;
  top: 7px;
  right: 7px;
  z-index: 3;
  box-sizing: border-box;
  width: 26px;
  height: 26px;
  padding: 0;
  border: 1px solid rgba(169, 210, 241, .9);
  border-radius: 50%;
  background: rgba(244, 250, 255, .86);
  color: var(--media-ink, #164387);
  font-size: 13px;
  line-height: 24px;
  text-align: center;
  box-shadow: 0 2px 6px rgba(22, 67, 135, .14);
  backdrop-filter: blur(6px);
}
.cp-ev.is-compact .cp-ev-tile.has-talk .cp-ev-zoom-float {
  right: 39px;
}
.cp-ev.is-compact .cp-ev-zoom-float:hover {
  border-color: #72b0f5;
  background: #fff;
  color: #2371f7;
  transform: scale(1.04);
}
/* 全屏单画面：放大对讲与退出按钮，并留出边距 */
.cp-ev-tile.is-focus .cp-ev-head .cp-ev-talk,
.cp-ev-tile.is-focus .cp-ev-head .cp-ev-zoom {
  width: 40px;
  height: 40px;
  border-width: 2px;
  font-size: 20px;
  line-height: 36px;
}
.cp-ev-tile.is-focus .cp-ev-head .cp-ev-talk-ico {
  width: 24px;
  height: 24px;
}
.cp-ev.is-compact .cp-ev-tile.is-focus .cp-ev-talk-float,
.cp-ev.is-compact .cp-ev-tile.is-focus .cp-ev-zoom-float {
  top: 18px;
  width: 44px;
  height: 44px;
  border-width: 2px;
  font-size: 21px;
  line-height: 40px;
}
.cp-ev.is-compact .cp-ev-tile.is-focus .cp-ev-talk-float {
  right: 18px;
}
.cp-ev.is-compact .cp-ev-tile.is-focus .cp-ev-zoom-float {
  right: 18px;
}
.cp-ev.is-compact .cp-ev-tile.is-focus.has-talk .cp-ev-zoom-float {
  right: 74px;
}
.cp-ev.is-compact .cp-ev-tile.is-focus .cp-ev-talk-ico {
  width: 26px;
  height: 26px;
}
</style>

<style>
/* 暗色主题：企业视频墙沿用面板深蓝底，物联感知模式自带深色变量 */
body.dark .cp-ev:not(.is-iot) {
  --ev-bg: #04182C;
  --ev-head: #062A4AB3;
  --ev-mask-bg: linear-gradient(#0B2E57F2, #082646F7);
  --ev-ink: #D8ECFF;
  --ev-ink-soft: #EAF7FF;
  --ev-btn-bg: #0A2A52cc;
  --ev-btn-ink: #8FBEE4;
  --ev-clock-shadow: 0 1px 2px #000;
  --ev-st-idle: #F5C451;
  --ev-st-online: #43D28C;
  --ev-st-error: #FF8A8A;
}
body.dark .cp-ev.is-compact .cp-ev-talk-float {
  border-color: var(--media-line, #326395);
  background: rgba(16, 46, 82, .86);
  color: var(--media-ink, #d8ecff);
  box-shadow: 0 2px 6px rgba(0, 0, 0, .35);
}
body.dark .cp-ev.is-compact .cp-ev-talk-float:hover:not(:disabled) {
  border-color: #5ca2e6;
  background: rgba(25, 67, 114, .94);
  color: #fff;
}
body.dark .cp-ev.is-compact .cp-ev-talk-float.on {
  border-color: #4da3ff;
  background: linear-gradient(135deg, #2d8cff, #1b63e6);
  color: #fff;
  box-shadow: 0 0 0 3px rgba(77, 163, 255, .28);
}
body.dark .cp-ev.is-compact .cp-ev-zoom-float {
  border-color: var(--media-line, #326395);
  background: rgba(16, 46, 82, .86);
  color: var(--media-ink, #d8ecff);
  box-shadow: 0 2px 6px rgba(0, 0, 0, .35);
}
body.dark .cp-ev.is-compact .cp-ev-zoom-float:hover {
  border-color: #5ca2e6;
  background: rgba(25, 67, 114, .94);
  color: #fff;
}
</style>
