<template>
  <Teleport to="body" :disabled="!isFullscreen">
    <div
      id="cp-video-root"
      ref="rootEl"
      class="cp-video"
      :class="{ 'is-fs': isFullscreen, 'is-law': activeType === 'law' }"
    >
      <div class="cp-video-top cp-live-head">
        <span class="cp-live-name">{{ headTitle }}<em v-if="headId" class="cp-live-id">{{ headId }}</em></span>
        <span class="cp-live-tools">
          <span v-if="activeType === 'law'" class="cp-live-st" :class="lawStateTone">● {{ lawStateText }}</span>
          <span v-if="activeType === 'law'" class="cp-law-layout" role="group" aria-label="画面布局">
            <button
              v-for="option in LAW_LAYOUTS"
              :key="option.value"
              type="button"
              class="cp-law-layout-btn"
              :class="{ on: lawLayout === option.value }"
              :aria-pressed="lawLayout === option.value"
              @click="setLawLayout(option.value)"
            >
              {{ option.label }}
            </button>
          </span>
          <span v-if="activeType === 'drone'" class="cp-live-st" :class="stateTone">● {{ stateText }}</span>
        </span>
      </div>

      <div class="cp-video-tabs">
        <div class="cp-video-tabgroup" role="tablist" aria-label="视频类型">
          <button
            type="button"
            role="tab"
            class="cp-video-tab"
            :class="{ on: activeType === 'drone' }"
            :aria-selected="activeType === 'drone'"
            @click="switchType('drone')"
          >
            无人机
          </button>
          <button
            type="button"
            role="tab"
            class="cp-video-tab"
            :class="{ on: activeType === 'law' }"
            :aria-selected="activeType === 'law'"
            @click="switchType('law')"
          >
            执法仪
          </button>
        </div>
        <button
          type="button"
          class="cp-live-tool cp-video-fsbtn"
          :class="{ on: isFullscreen }"
          :title="isFullscreen ? '退出全屏（Esc）' : '全屏查看'"
          :aria-label="isFullscreen ? '退出全屏' : '全屏查看'"
          @click="toggleFullscreen"
        >
          <svg v-if="!isFullscreen" viewBox="0 0 12 12" aria-hidden="true">
            <path
              d="M1 4.5V1h3.5M7.5 1H11v3.5M11 7.5V11H7.5M4.5 11H1V7.5"
              fill="none"
              stroke="currentColor"
              stroke-width="1.4"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
          <svg v-else viewBox="0 0 12 12" aria-hidden="true">
            <path
              d="M4.5 1v3.5H1M11 4.5H7.5V1M7.5 11V7.5H11M1 7.5h3.5V11"
              fill="none"
              stroke="currentColor"
              stroke-width="1.4"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
          <span>{{ isFullscreen ? '退出' : '全屏' }}</span>
        </button>
      </div>

      <div class="cp-video-body">
        <div v-if="activeType === 'law'" class="cp-law-hls">
          <HlsVideoWall
            ref="lawWall"
            :cameras="lawCameras"
            v-model:layout="lawLayout"
            :layouts="[1, 2, 4]"
            :show-bar="false"
            :show-fullscreen="false"
            iot
            @summary="onLawSummary"
          />
        </div>

        <video
          v-show="activeType === 'drone'"
          ref="videoEl"
          class="cp-live-video"
          controls
          muted
          autoplay
          playsinline
          @playing="onPlaying"
          @timeupdate="onTimeUpdate"
          @error="onVideoError"
        />

        <div v-if="activeType === 'drone' && showMask" class="cp-live-mask" :class="{ ghost: maskGhost }">
          <template v-if="state === 'blocked'">
            <p>{{ message }}</p>
            <button type="button" @click="startPlayback">点击播放</button>
          </template>
          <template v-else>
            <span class="cp-live-dot" :class="stateTone" />
            <p>{{ message }}</p>
            <button v-if="canRetry" type="button" @click="startPlayback">重新连接</button>
          </template>
        </div>

      </div>

      <div v-if="activeType === 'drone'" class="cp-video-foot">
        <span class="cp-vn">实时直播 · HTTP-FLV</span>
        <button type="button" :disabled="state === 'connecting'" @click="startPlayback">↻ 刷新</button>
      </div>
      <div v-if="activeType === 'law'" class="cp-video-foot">
        <span class="cp-vn">实时视频 · HLS</span>
        <button type="button" @click="refreshLaw">↻ 刷新</button>
      </div>

    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, shallowRef } from 'vue'
import mpegts from 'mpegts.js'
import { resolveUavLiveSource, liveDroneId } from '../live'
import HlsVideoWall from '@/components/video/HlsVideoWall.vue'
import { LAW_ENFORCEMENT_CAMERAS } from '../law-enforcement-cameras'

type LiveState = 'connecting' | 'playing' | 'stalled' | 'error' | 'blocked' | 'unsupported'
type VideoType = 'drone' | 'law'
type MpegtsPlayer = ReturnType<typeof mpegts.createPlayer>

/** 连接超时：超过该时长仍未出画面则判定失败 */
const CONNECT_TIMEOUT = 12_000
/** 断流判定：画面时间超过该时长不前进视为断流 */
const STALL_TIMEOUT = 10_000
const WATCH_INTERVAL = 2_000

const videoEl = ref<HTMLVideoElement | null>(null)
const player = shallowRef<MpegtsPlayer | null>(null)
const state = ref<LiveState>('connecting')
const message = ref('正在连接无人机直播…')
/** 当前直播无人机设备号，与地图无人机点位 droneId 一致 */
const droneId = liveDroneId()

/** 视频类型：无人机单路直播 / 执法仪 HLS 视频墙 */
const activeType = ref<VideoType>('drone')

type LawLayout = 1 | 2 | 4
const LAW_LAYOUTS: { value: LawLayout; label: string }[] = [
  { value: 1, label: '单屏' },
  { value: 2, label: '双屏' },
  { value: 4, label: '四屏' },
]
/** 执法仪点位：与加工企业视频走同一 /api/v1/video/preview-url 取流 */
const lawCameras = LAW_ENFORCEMENT_CAMERAS
/** 宫格布局：单屏 / 双屏（左右并排）/ 四屏（2×2），默认双屏 */
const lawLayout = ref<LawLayout>(2)
const lawWall = ref<InstanceType<typeof HlsVideoWall> | null>(null)

type LawSummary = { phase: 'idle' | 'loading' | 'playing' | 'error'; online: number; total: number }
const lawSummary = ref<LawSummary>({ phase: 'loading', online: 0, total: lawCameras.length })
/** 标题栏状态与无人机页签共用 cp-live-st 样式 */
const lawStateText = computed(() => {
  const { phase, online, total } = lawSummary.value
  if (phase === 'error') return `连接失败 ${online}/${total}`
  if (phase === 'playing') return `直播中 ${online}/${total}`
  return '连接中'
})
const lawStateTone = computed(() =>
  lawSummary.value.phase === 'error' ? 'err' : lawSummary.value.phase === 'playing' ? 'on' : 'wait',
)
function onLawSummary(value: LawSummary) {
  lawSummary.value = value
}
function refreshLaw() {
  lawWall.value?.refreshAll()
}

const headTitle = computed(() => (activeType.value === 'drone' ? '无人机实时画面' : '执法仪画面'))
const headId = computed(() => (activeType.value === 'drone' ? droneId : ''))

/** 卡片根节点：全屏时 Teleport 到 body，仍是同一个 DOM 与 video 元素 */
const rootEl = ref<HTMLElement | null>(null)
/** 页面内全屏遮罩状态 */
const isFullscreen = ref(false)
/** 是否由本组件成功进入浏览器原生全屏，用于同步 Esc 退出 */
let nativeFullscreen = false

const stateText = computed(() => {
  switch (state.value) {
    case 'playing':
      return '直播中'
    case 'stalled':
      return '信号中断'
    case 'blocked':
      return '待播放'
    case 'unsupported':
      return '不支持'
    case 'error':
      return '连接失败'
    default:
      return '连接中'
  }
})

const stateTone = computed(() =>
  state.value === 'playing'
    ? 'on'
    : state.value === 'stalled'
      ? 'warn'
      : state.value === 'connecting' || state.value === 'blocked'
        ? 'wait'
        : 'err',
)

const showMask = computed(() => state.value !== 'playing')
const maskGhost = computed(() => state.value === 'stalled')
const canRetry = computed(() => state.value === 'error' || state.value === 'stalled')

let connectTimer: number | null = null
let watchTimer: number | null = null
let lastProgressAt = 0

function clearConnectTimer() {
  if (connectTimer !== null) {
    window.clearTimeout(connectTimer)
    connectTimer = null
  }
}

function destroyPlayer() {
  clearConnectTimer()
  const current = player.value
  player.value = null
  if (!current) return
  try {
    current.pause()
    current.unload()
    current.detachMediaElement()
    current.destroy()
  } catch {
    // 播放器可能已被内部销毁，忽略即可
  }
}

function fail(text: string) {
  destroyPlayer()
  state.value = 'error'
  message.value = text
}

/** 创建播放器并拉流；重试时先销毁旧实例 */
function startPlayback() {
  const el = videoEl.value
  if (!el) return

  destroyPlayer()

  const source = resolveUavLiveSource()
  if (source.reason) {
    state.value = 'error'
    message.value = source.reason
    return
  }
  if (!mpegts.isSupported()) {
    state.value = 'unsupported'
    message.value = '当前浏览器不支持 MSE 播放，无法拉取 HTTP-FLV 直播，请使用最新版 Chrome / Edge。'
    return
  }

  state.value = 'connecting'
  message.value = '正在连接无人机直播…'
  lastProgressAt = Date.now()

  let instance: MpegtsPlayer
  try {
    instance = mpegts.createPlayer(
      { type: 'flv', isLive: true, url: source.url },
      {
        enableStashBuffer: false,
        stashInitialSize: 128,
        liveBufferLatencyChasing: true,
        lazyLoad: false,
        autoCleanupSourceBuffer: true,
      },
    )
  } catch {
    fail('直播播放器初始化失败，请点击重新连接')
    return
  }

  instance.on(mpegts.Events.ERROR, (_type: string, detail: string) => {
    if (player.value !== instance) return
    fail(
      detail === mpegts.ErrorDetails.NETWORK_EXCEPTION
        ? '直播流连接失败，请检查网络或流地址'
        : '直播流加载失败，请稍后重试',
    )
  })

  instance.attachMediaElement(el)
  instance.load()
  player.value = instance

  connectTimer = window.setTimeout(() => {
    if (player.value === instance && state.value === 'connecting') {
      fail('连接直播流超时，请检查网络或流地址')
    }
  }, CONNECT_TIMEOUT)

  void Promise.resolve(instance.play()).catch(() => {
    if (player.value !== instance) return
    clearConnectTimer()
    state.value = 'blocked'
    message.value = '浏览器已阻止自动播放，请点击下方按钮开始播放'
  })
}

function onPlaying() {
  clearConnectTimer()
  lastProgressAt = Date.now()
  state.value = 'playing'
  message.value = ''
}

function onTimeUpdate() {
  lastProgressAt = Date.now()
  if (state.value === 'stalled') {
    state.value = 'playing'
    message.value = ''
  }
}

function onVideoError() {
  if (state.value === 'error' || state.value === 'unsupported') return
  fail('视频解码失败，请点击重新连接')
}

function checkStall() {
  if (activeType.value !== 'drone') return
  if (state.value !== 'playing') return
  if (Date.now() - lastProgressAt <= STALL_TIMEOUT) return
  state.value = 'stalled'
  message.value = '直播信号中断，等待恢复；可点击重新连接'
}

/** 切走无人机 tab：暂停播放但保留播放器实例，不重建、不重新拉流 */
function pauseDrone() {
  clearConnectTimer()
  try {
    player.value?.pause()
  } catch {
    // 播放器可能已被内部销毁，忽略
  }
  videoEl.value?.pause()
}

/** 切回无人机 tab：复用同一个播放器实例继续播放 */
function resumeDrone() {
  if (state.value === 'error' || state.value === 'unsupported') return
  const el = videoEl.value
  const instance = player.value
  if (!el) return
  if (!instance) {
    startPlayback()
    return
  }
  if (state.value === 'connecting') {
    connectTimer = window.setTimeout(() => {
      if (player.value === instance && state.value === 'connecting') {
        fail('连接直播流超时，请检查网络或流地址')
      }
    }, CONNECT_TIMEOUT)
  }
  void Promise.resolve(instance.play()).catch(() => {
    if (player.value !== instance) return
    state.value = 'blocked'
    message.value = '浏览器已阻止自动播放，请点击下方按钮开始播放'
  })
}

/** 切换视频类型；切走无人机时暂停播放，切回时复用播放器继续播放 */
function switchType(type: VideoType) {
  if (activeType.value === type) return
  if (type === 'law') pauseDrone()
  else resumeDrone()
  activeType.value = type
}

function setLawLayout(layout: LawLayout) {
  lawLayout.value = layout
}

/**
 * 全屏查看：优先用页面内遮罩层（Teleport 到 body 并固定铺满视口），
 * 同时也尝试进入浏览器原生全屏；原生全屏不可用或被拒绝时仅保留遮罩层。
 * 整个过程不销毁、不重建 video 与播放器，拉流不中断。
 */
async function enterFullscreen() {
  if (isFullscreen.value) return
  isFullscreen.value = true
  await nextTick()
  const el = rootEl.value
  if (!el) return
  try {
    if (document.fullscreenEnabled && !document.fullscreenElement) {
      await el.requestFullscreen()
      nativeFullscreen = true
    }
  } catch {
    // 原生全屏被拒绝（如 iframe 权限限制）时，遮罩层方案照常生效
    nativeFullscreen = false
  }
}

async function exitFullscreen() {
  if (document.fullscreenElement === rootEl.value) {
    try {
      await document.exitFullscreen()
    } catch {
      // 退出原生全屏失败时继续收起遮罩层
    }
  }
  nativeFullscreen = false
  isFullscreen.value = false
}

function toggleFullscreen() {
  if (isFullscreen.value) void exitFullscreen()
  else void enterFullscreen()
}

/** 用户通过 Esc / 系统手势退出原生全屏时，同步收起遮罩层 */
function onFullscreenChange() {
  if (!document.fullscreenElement && nativeFullscreen) {
    nativeFullscreen = false
    isFullscreen.value = false
  }
}

function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape' && isFullscreen.value) void exitFullscreen()
}

onMounted(() => {
  startPlayback()
  watchTimer = window.setInterval(checkStall, WATCH_INTERVAL)
  window.addEventListener('keydown', onKeydown)
  document.addEventListener('fullscreenchange', onFullscreenChange)
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeydown)
  document.removeEventListener('fullscreenchange', onFullscreenChange)
  if (document.fullscreenElement === rootEl.value) {
    document.exitFullscreen().catch(() => {})
  }
  isFullscreen.value = false
  if (watchTimer !== null) {
    window.clearInterval(watchTimer)
    watchTimer = null
  }
  destroyPlayer()
})
</script>

<style scoped>
/* 执法仪 HLS 视频墙：铺满卡片内容区，与企业视频墙共用同一套取流与播放逻辑 */
.cp-law-hls {
  position: absolute;
  inset: 0;
  display: flex;
  min-height: 0;
}
</style>
