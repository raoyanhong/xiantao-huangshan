<template>
  <el-dialog
    v-model="visible"
    class="xt-dialog ec-dialog"
    width="380px"
    append-to="#stage"
    align-center
    :lock-scroll="false"
    :z-index="95"
    :show-close="false"
    modal-class="xt-mask"
    aria-label="专家语音连线"
  >
    <div class="ec-wrap">
      <div class="ec-topbar">
        <span class="ec-brand">
          <i class="ec-dot" />
          专家语音连线
        </span>
        <span class="ec-hd">高清语音</span>
        <button class="ec-close" type="button" aria-label="挂断并关闭" @click="visible = false">✕</button>
      </div>

      <div class="ec-stage">
        <div class="ec-avatar-box">
          <span class="ec-ring r1" />
          <span class="ec-ring r2" />
          <span class="ec-ring r3" />
          <div
            class="ec-avatar"
            :style="avatarSrc ? { backgroundImage: `url(${avatarSrc})` } : undefined"
          >
            <span v-if="!avatarSrc">{{ expert?.name?.slice(0, 1) || '专' }}</span>
          </div>
        </div>

        <div class="ec-name-row">
          <h3>{{ expert?.name }}</h3>
          <span v-if="expert?.category" class="ec-badge">{{ expert.category }}</span>
        </div>
        <p class="ec-title">{{ expert?.title || '仙桃黄鳝产业特聘专家' }}</p>

        <div class="ec-status">
          <div class="ec-waves" aria-hidden="true">
            <i v-for="n in 5" :key="n" />
          </div>
          <span class="ec-status-text">正在呼叫中，等待专家接听<i class="ec-dots" /></span>
        </div>
        <div class="ec-timer">已响铃 {{ formattedTime }}</div>
      </div>

      <div class="ec-actions">
        <button
          type="button"
          class="ec-btn"
          :class="{ 'is-on': muted }"
          @click="muted = !muted"
        >
          <span class="ec-ico">
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
              <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
              <line x1="12" y1="19" x2="12" y2="23" />
              <line x1="8" y1="23" x2="16" y2="23" />
              <line v-if="muted" x1="2" y1="2" x2="22" y2="22" />
            </svg>
          </span>
          <em>{{ muted ? '已静音' : '静音' }}</em>
        </button>

        <button type="button" class="ec-btn is-hangup" @click="visible = false">
          <span class="ec-ico">
            <svg viewBox="0 0 24 24" width="26" height="26" fill="currentColor">
              <path d="M12 9c-1.6 0-3.15.25-4.6.72v3.1c0 .39-.23.74-.56.9-.98.49-1.87 1.12-2.66 1.85-.18.18-.43.28-.7.28-.28 0-.53-.11-.71-.29L.29 13.08a.996.996 0 0 1 0-1.41C2.74 9.16 7.06 7.5 12 7.5s9.26 1.66 11.71 4.17c.39.39.39 1.02 0 1.41l-2.48 2.48c-.18.18-.43.29-.71.29-.27 0-.52-.1-.7-.28a11.27 11.27 0 0 0-2.67-1.85.996.996 0 0 1-.56-.9v-3.1C15.15 9.25 13.6 9 12 9z" />
            </svg>
          </span>
          <em>挂断</em>
        </button>

        <button
          type="button"
          class="ec-btn"
          :class="{ 'is-on': speaker }"
          @click="speaker = !speaker"
        >
          <span class="ec-ico">
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
              <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
              <path v-if="speaker" d="M19.07 4.93a10 10 0 0 1 0 14.14" />
            </svg>
          </span>
          <em>{{ speaker ? '免提已开' : '免提' }}</em>
        </button>
      </div>
    </div>
  </el-dialog>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { env } from '@/config/env'
import { useEscapeClose } from '@/composables/useEscapeClose'
import type { Expert } from '@/modules/seed-chain/types'

const props = defineProps<{
  open: boolean
  expert: Expert | null
}>()

const emit = defineEmits<{
  close: []
}>()

const visible = computed({
  get: () => props.open,
  set: value => {
    if (!value) emit('close')
  },
})

useEscapeClose(visible, () => emit('close'))

const avatarSrc = computed(() => {
  const path = props.expert?.avatar
  if (!path) return ''
  return path.startsWith('/') ? `${env.baseUrl}${path.slice(1)}` : path
})

const muted = ref(false)
const speaker = ref(true)
const seconds = ref(0)
let timer: number | undefined

const formattedTime = computed(() => {
  const m = String(Math.floor(seconds.value / 60)).padStart(2, '0')
  const s = String(seconds.value % 60).padStart(2, '0')
  return `${m}:${s}`
})

function stopTimer() {
  if (timer !== undefined) {
    window.clearInterval(timer)
    timer = undefined
  }
}

watch(
  () => props.open,
  open => {
    stopTimer()
    if (open) {
      muted.value = false
      speaker.value = true
      seconds.value = 0
      timer = window.setInterval(() => {
        seconds.value += 1
      }, 1000)
    }
  },
  { immediate: true },
)

onBeforeUnmount(stopTimer)
</script>

<style>
.el-dialog.xt-dialog.ec-dialog {
  width: 380px;
  padding: 0;
  border-radius: 14px;
  overflow: hidden;
  border: 1px solid rgba(255, 255, 255, 0.92);
  background: linear-gradient(180deg, rgba(246, 252, 255, 0.97) 0%, rgba(214, 236, 255, 0.96) 100%);
  box-shadow: 0 20px 52px rgba(14, 58, 114, 0.32);
}
.el-dialog.xt-dialog.ec-dialog .el-dialog__header {
  display: none;
}
.el-dialog.xt-dialog.ec-dialog .el-dialog__body {
  padding: 0;
}
body.dark .el-dialog.xt-dialog.ec-dialog {
  border-color: #2468a6;
  background: linear-gradient(180deg, rgba(13, 47, 89, 0.97) 0%, rgba(7, 29, 58, 0.98) 100%);
}
</style>

<style scoped>
.ec-wrap {
  display: flex;
  flex-direction: column;
  padding: 16px 22px 26px;
}
.ec-topbar {
  display: flex;
  align-items: center;
  gap: 8px;
}
.ec-brand {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 14px;
  font-weight: 700;
  color: #164387;
}
.ec-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #11ca14;
  box-shadow: 0 0 8px rgba(17, 202, 20, 0.7);
  animation: ec-blink 1.4s ease-in-out infinite;
}
.ec-hd {
  padding: 1px 7px;
  border-radius: 10px;
  background: rgba(35, 113, 247, 0.12);
  border: 1px solid rgba(35, 113, 247, 0.3);
  color: #2371f7;
  font-size: 11px;
  font-weight: 600;
}
.ec-close {
  margin-left: auto;
  width: 28px;
  height: 28px;
  border: 1px solid rgba(22, 67, 135, 0.18);
  border-radius: 6px;
  background: rgba(255, 255, 255, 0.72);
  color: #164387;
  font-size: 14px;
  cursor: pointer;
}
.ec-close:hover {
  background: #fff;
  color: #2371f7;
}
.ec-stage {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 26px 0 28px;
}
.ec-avatar-box {
  position: relative;
  width: 120px;
  height: 120px;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 18px;
}
.ec-ring {
  position: absolute;
  inset: 6px;
  border-radius: 50%;
  border: 2px solid rgba(35, 113, 247, 0.48);
  animation: ec-ripple 2.4s cubic-bezier(0.22, 0.61, 0.36, 1) infinite;
}
.ec-ring.r2 {
  animation-delay: 0.8s;
}
.ec-ring.r3 {
  animation-delay: 1.6s;
}
.ec-avatar {
  position: relative;
  z-index: 2;
  width: 104px;
  height: 104px;
  border-radius: 50%;
  border: 3px solid #fff;
  background: linear-gradient(135deg, #4ba3ff, #2371f7);
  background-size: cover;
  background-position: center top;
  box-shadow: 0 8px 22px rgba(35, 113, 247, 0.28);
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  font-size: 36px;
  font-weight: 700;
}
.ec-name-row {
  display: flex;
  align-items: center;
  gap: 8px;
}
.ec-name-row h3 {
  margin: 0;
  font-size: 22px;
  font-weight: 800;
  color: #164387;
}
.ec-badge {
  padding: 2px 8px;
  border-radius: 10px;
  background: #ff4f52;
  color: #fff;
  font-size: 11.5px;
  font-weight: 600;
}
.ec-title {
  margin: 6px 0 18px;
  font-size: 13px;
  color: #2371f7;
  text-align: center;
}
.ec-status {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 6px 14px;
  border-radius: 20px;
  background: rgba(255, 255, 255, 0.78);
  border: 1px solid rgba(142, 192, 246, 0.7);
  color: #164387;
  font-size: 13px;
  font-weight: 600;
}
.ec-waves {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  height: 14px;
}
.ec-waves i {
  display: block;
  width: 3px;
  height: 6px;
  border-radius: 2px;
  background: #2371f7;
  animation: ec-wave 1.1s ease-in-out infinite;
}
.ec-waves i:nth-child(2) { animation-delay: 0.15s; }
.ec-waves i:nth-child(3) { animation-delay: 0.3s; }
.ec-waves i:nth-child(4) { animation-delay: 0.45s; }
.ec-waves i:nth-child(5) { animation-delay: 0.6s; }
.ec-dots::after {
  content: '';
  display: inline-block;
  width: 14px;
  text-align: left;
  animation: ec-dots 1.5s steps(4, end) infinite;
}
.ec-timer {
  margin-top: 8px;
  font-family: Bebas, "Microsoft YaHei", sans-serif;
  font-size: 16px;
  letter-spacing: 1px;
  color: #5b7ba6;
}
.ec-actions {
  display: flex;
  align-items: flex-start;
  justify-content: space-around;
  padding-top: 6px;
}
.ec-btn {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 7px;
  border: 0;
  background: transparent;
  cursor: pointer;
}
.ec-btn .ec-ico {
  width: 52px;
  height: 52px;
  border-radius: 50%;
  border: 1px solid rgba(142, 192, 246, 0.85);
  background: rgba(255, 255, 255, 0.85);
  color: #164387;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: transform 0.15s ease, background 0.15s ease;
}
.ec-btn:hover .ec-ico {
  transform: translateY(-2px);
}
.ec-btn.is-on .ec-ico {
  background: linear-gradient(180deg, #4ba3ff, #2371f7);
  border-color: #2371f7;
  color: #fff;
}
.ec-btn.is-hangup .ec-ico {
  width: 60px;
  height: 60px;
  margin-top: -4px;
  border: 0;
  background: linear-gradient(135deg, #ff5e62 0%, #e52d34 100%);
  color: #fff;
  box-shadow: 0 8px 20px rgba(229, 45, 52, 0.38);
}
.ec-btn em {
  font-style: normal;
  font-size: 12.5px;
  font-weight: 600;
  color: #4a6890;
}
.ec-btn.is-hangup em {
  color: #e52d34;
}

@keyframes ec-ripple {
  0% { transform: scale(0.95); opacity: 0.75; }
  100% { transform: scale(1.62); opacity: 0; }
}
@keyframes ec-wave {
  0%, 100% { height: 5px; }
  50% { height: 14px; }
}
@keyframes ec-blink {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.35; }
}
@keyframes ec-dots {
  0% { content: ''; }
  25% { content: '.'; }
  50% { content: '..'; }
  75% { content: '...'; }
}

body.dark .ec-brand,
body.dark .ec-name-row h3 {
  color: #e2f2ff;
}
body.dark .ec-close {
  background: rgba(14, 53, 98, 0.85);
  border-color: #2b73b5;
  color: #d8ecff;
}
body.dark .ec-status {
  background: rgba(14, 53, 98, 0.8);
  border-color: #25649e;
  color: #d8ecff;
}
body.dark .ec-timer,
body.dark .ec-btn em {
  color: #8fbee4;
}
body.dark .ec-btn .ec-ico {
  background: rgba(14, 53, 98, 0.85);
  border-color: #25649e;
  color: #d8ecff;
}
body.dark .ec-btn.is-hangup em {
  color: #ff6b70;
}
</style>
