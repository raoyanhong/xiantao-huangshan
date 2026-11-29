<template>
  <el-dialog
    v-model="visible"
    class="xt-dialog ded-dialog"
    width="908px"
    append-to="#stage"
    align-center
    :lock-scroll="false"
    :z-index="95"
    :show-close="false"
    modal-class="ded-mask"
    aria-label="待处理事件"
  >
    <div class="ded-shell">
      <div class="ded-header">
        <span class="ded-diamond"><i /></span>
        <h2>待处理事件</h2>
        <button class="ded-close" type="button" aria-label="关闭" @click="visible = false">✕</button>
      </div>

      <div class="ded-body">
        <!-- 左侧：处置事件信息 + 视频及图片 (572px) -->
        <div class="ded-left">
          <div class="ded-subhead">
            <span>处置事件信息</span>
          </div>
          <div class="ded-info-card">
            <div class="ded-event-title">{{ displayTitle }}</div>
            <div class="ded-event-time">{{ detail.time }}</div>
            <div class="ded-kv-box">
              <div class="ded-kv-row">
                <span class="k">当事人</span>
                <span class="v">{{ detail.party }}</span>
              </div>
              <div class="ded-kv-row">
                <span class="k">抽查地点</span>
                <span class="v">{{ detail.location }}</span>
              </div>
              <div class="ded-kv-row">
                <span class="k">抽查单位</span>
                <span class="v">{{ detail.unit }}</span>
              </div>
              <div class="ded-kv-row">
                <span class="k">不合格项</span>
                <span class="v">{{ detail.item }}</span>
              </div>
            </div>
          </div>

          <div class="ded-subhead ded-media-head">
            <span>视频及图片</span>
            <div class="ded-tabs">
              <button
                type="button"
                :class="{ 'is-active': mediaTab === 'uav' }"
                @click="mediaTab = 'uav'"
              >无人机</button>
              <button
                type="button"
                :class="{ 'is-active': mediaTab === 'recorder' }"
                @click="mediaTab = 'recorder'"
              >执法仪</button>
            </div>
          </div>
          <div class="ded-media-card">
            <img :src="mediaTab === 'uav' ? photo1 : photo2" alt="现场取证照片1" />
            <img :src="mediaTab === 'uav' ? photo2 : photo1" alt="现场取证照片2" />
          </div>
        </div>

        <!-- 右侧：处置流程 (286px) -->
        <div class="ded-right">
          <div class="ded-subhead">
            <span>处置流程</span>
          </div>
          <div class="ded-flow-card">
            <div class="ded-search">
              <input v-model.trim="searchText" type="text" placeholder="" aria-label="搜索处置流程" />
              <button type="button" aria-label="搜索">
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <circle cx="11" cy="11" r="7" />
                  <line x1="20" y1="20" x2="16.2" y2="16.2" />
                </svg>
              </button>
            </div>

            <div class="ded-timeline">
              <div
                v-for="(step, idx) in filteredSteps"
                :key="step.tag + step.time"
                class="ded-step"
                :class="{ 'is-active': activeStep === idx }"
                @click="activeStep = idx"
              >
                <span class="ded-node-dot" />
                <div class="ded-step-main">
                  <div class="ded-step-head">
                    <span class="ded-step-tag">{{ step.tag }}</span>
                    <span class="ded-step-time">{{ step.time }}</span>
                  </div>
                  <div class="ded-step-desc">{{ step.content }}</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </el-dialog>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useEscapeClose } from '@/composables/useEscapeClose'
import photo1 from '@/assets/image/topic/safety/disposal_photo_1.png'
import photo2 from '@/assets/image/topic/safety/disposal_photo_2.png'
import type { DisposalEventDetail } from '../figmaData'

const props = defineProps<{
  open: boolean
  eventTitle?: string
  detail: DisposalEventDetail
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

const displayTitle = computed(() => props.eventTitle || props.detail.title)
const mediaTab = ref<'uav' | 'recorder'>('uav')
const searchText = ref('')
const activeStep = ref(1)

const filteredSteps = computed(() => {
  const kw = searchText.value.toLowerCase()
  if (!kw) return props.detail.steps
  return props.detail.steps.filter(s => `${s.tag} ${s.time} ${s.content}`.toLowerCase().includes(kw))
})

watch(
  () => props.open,
  open => {
    if (open) {
      mediaTab.value = 'uav'
      searchText.value = ''
      const hi = props.detail.steps.findIndex(s => s.isHighlight)
      activeStep.value = hi >= 0 ? hi : 1
    }
  },
)
</script>

<style>
.ded-mask {
  background: rgba(12, 38, 72, 0.22) !important;
  backdrop-filter: blur(2px);
}
.el-dialog.xt-dialog.ded-dialog {
  width: 908px;
  padding: 0;
  border-radius: 4px;
  overflow: hidden;
  border: 1px solid rgba(255, 255, 255, 0.92);
  background: linear-gradient(180deg, rgba(236, 247, 255, 0.92) 0%, rgba(218, 238, 255, 0.88) 100%);
  backdrop-filter: blur(20px);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.95),
    inset 0 0 24px rgba(135, 198, 250, 0.35),
    0 16px 40px rgba(14, 58, 114, 0.26);
}
.el-dialog.xt-dialog.ded-dialog .el-dialog__header {
  display: none;
}
.el-dialog.xt-dialog.ded-dialog .el-dialog__body {
  padding: 0;
}
body.dark .el-dialog.xt-dialog.ded-dialog {
  border-color: #2468a6;
  background: linear-gradient(180deg, rgba(13, 47, 89, 0.94) 0%, rgba(7, 29, 58, 0.96) 100%);
}
</style>

<style scoped>
.ded-shell {
  width: 908px;
  height: 598px;
  display: flex;
  flex-direction: column;
  font-family: "Microsoft YaHei", "PingFang SC", sans-serif;
}
.ded-header {
  height: 41px;
  flex: none;
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 0 14px 0 18px;
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.55) 0%, rgba(226, 242, 255, 0.12) 100%);
}
.ded-diamond {
  width: 22px;
  height: 22px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 3px;
  background: rgba(255, 255, 255, 0.82);
  box-shadow: 0 0 6px rgba(255, 255, 255, 0.8);
  transform: rotate(45deg);
}
.ded-diamond i {
  width: 8px;
  height: 8px;
  border-radius: 1px;
  background: #ffae00;
}
.ded-header h2 {
  margin: 0;
  font-size: 16px;
  font-weight: 700;
  line-height: 32px;
  color: #164387;
}
.ded-close {
  margin-left: auto;
  width: 28px;
  height: 28px;
  border: 0;
  background: transparent;
  color: #6b8cb5;
  font-size: 18px;
  line-height: 28px;
  cursor: pointer;
}
.ded-close:hover {
  color: #2371f7;
}
.ded-body {
  flex: 1 1 0;
  min-height: 0;
  display: grid;
  grid-template-columns: 572px 286px;
  gap: 16px;
  padding: 0 17px 17px;
}
.ded-left,
.ded-right {
  display: flex;
  flex-direction: column;
  min-height: 0;
}
.ded-subhead {
  height: 32px;
  flex: none;
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 8px;
  font-size: 16px;
  font-weight: 700;
  color: #164387;
}
.ded-subhead > span {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}
.ded-subhead > span::before {
  content: '';
  width: 3px;
  height: 16px;
  border-radius: 2px;
  background: #2371f7;
}
.ded-info-card {
  height: 240px;
  flex: none;
  padding: 14px 8px 8px;
  border: 1px solid rgba(205, 232, 252, 0.85);
  border-radius: 4px;
  background: rgba(226, 242, 255, 0.52);
  box-shadow: inset 0 0 18px rgba(145, 206, 252, 0.42);
}
.ded-event-title {
  padding-left: 16px;
  font-size: 16px;
  font-weight: 700;
  line-height: 21px;
  color: #164387;
}
.ded-event-time {
  margin-top: 5px;
  padding-left: 16px;
  font-size: 16px;
  line-height: 21px;
  color: #164387;
}
.ded-kv-box {
  margin-top: 9px;
  height: 160px;
  padding: 8px 10px;
  border-radius: 4px;
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.42) 0%, rgba(226, 242, 255, 0.22) 100%);
  display: flex;
  flex-direction: column;
  gap: 5px;
}
.ded-kv-row {
  height: 32px;
  display: flex;
  align-items: center;
  padding: 0 8px;
  border-radius: 4px;
  background: linear-gradient(90deg, rgba(164, 214, 255, 0.52) 0%, rgba(214, 236, 255, 0.26) 48%, rgba(226, 242, 255, 0) 100%);
  font-size: 16px;
  color: #164387;
}
.ded-kv-row .k {
  flex: 0 0 76px;
  width: 76px;
  font-weight: 700;
  color: #164387;
}
.ded-kv-row .v {
  flex: 1 1 auto;
  min-width: 0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.ded-media-head {
  margin-top: 8px;
}
.ded-tabs {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}
.ded-tabs button {
  min-width: 76px;
  height: 30px;
  padding: 0 12px;
  border: 1px solid rgba(255, 255, 255, 0.94);
  border-radius: 2px;
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.92) 0%, rgba(226, 242, 255, 0.78) 100%);
  color: #666;
  font-size: 16px;
  line-height: 28px;
  cursor: pointer;
}
.ded-tabs button.is-active {
  border-color: transparent;
  border-bottom: 2px solid #ffae00;
  background: linear-gradient(180deg, #74b7ff 0%, #2371f7 100%);
  color: #eaf6ff;
}
.ded-media-card {
  height: 210px;
  flex: none;
  display: grid;
  grid-template-columns: repeat(2, 274px);
  gap: 8px;
  padding: 8px;
  border: 1px solid rgba(205, 232, 252, 0.85);
  border-radius: 4px;
  background: rgba(226, 242, 255, 0.52);
  box-shadow: inset 0 0 18px rgba(145, 206, 252, 0.42);
}
.ded-media-card img {
  width: 274px;
  height: 194px;
  object-fit: cover;
  border-radius: 4px;
}

/* 右侧处置流程 (286x500) */
.ded-flow-card {
  height: 500px;
  flex: none;
  display: flex;
  flex-direction: column;
  padding: 10px;
  border: 1px solid rgba(205, 232, 252, 0.85);
  border-radius: 4px;
  background: rgba(226, 242, 255, 0.52);
  box-shadow: inset 0 0 18px rgba(145, 206, 252, 0.42);
}
.ded-search {
  display: flex;
  gap: 8px;
  height: 40px;
  flex: none;
  margin-bottom: 6px;
}
.ded-search input {
  width: 214px;
  flex: 1 1 auto;
  min-width: 0;
  height: 40px;
  padding: 0 12px;
  border: 1px solid #eaf6ff;
  border-radius: 4px;
  background: linear-gradient(180deg, rgba(254, 254, 255, 0.88) 0%, rgba(220, 238, 255, 0.78) 100%);
  color: #164387;
  font-size: 15px;
  outline: none;
}
.ded-search input:focus {
  border-color: #62a6ff;
}
.ded-search button {
  width: 44px;
  height: 40px;
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: 1px solid #eaf6ff;
  border-radius: 4px;
  background: linear-gradient(180deg, #ffffff 0%, #cbe5f8 100%);
  color: #2371f7;
  cursor: pointer;
}
.ded-timeline {
  position: relative;
  flex: 1 1 0;
  min-height: 0;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 2px;
  scrollbar-width: none;
}
.ded-timeline::-webkit-scrollbar {
  display: none;
}
.ded-timeline::before {
  content: '';
  position: absolute;
  left: 14px;
  top: 18px;
  bottom: 24px;
  width: 1px;
  background: rgba(142, 192, 246, 0.75);
  pointer-events: none;
}
.ded-step {
  position: relative;
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 8px 10px 10px 10px;
  border-radius: 2px;
  cursor: pointer;
  transition: background 0.15s ease;
}
.ded-step:hover:not(.is-active) {
  background: rgba(255, 255, 255, 0.35);
}
.ded-step.is-active {
  background: linear-gradient(180deg, rgba(114, 178, 255, 0.92) 0%, #2371f7 100%);
  border-bottom: 2px solid #ffae00;
  box-shadow: 0 4px 12px rgba(35, 113, 247, 0.25);
}
.ded-node-dot {
  position: relative;
  z-index: 1;
  width: 8px;
  height: 8px;
  margin-top: 8px;
  flex: none;
  border-radius: 50%;
  background: #11ca14;
  box-shadow: 0 0 0 3px rgba(17, 202, 20, 0.18);
}
.ded-step.is-active .ded-node-dot {
  background: #ff4f52;
  box-shadow: 0 0 0 3px rgba(255, 79, 82, 0.28);
}
.ded-step-main {
  flex: 1 1 auto;
  min-width: 0;
}
.ded-step-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.ded-step-tag {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: 24px;
  padding: 0 10px;
  border-radius: 24px;
  background: #2371f7;
  color: #fff;
  font-size: 14px;
  font-weight: 500;
  line-height: 24px;
  white-space: nowrap;
}
.ded-step-time {
  font-size: 16px;
  font-weight: 700;
  line-height: 21px;
  color: #164387;
  white-space: nowrap;
}
.ded-step.is-active .ded-step-time {
  color: #eaf6ff;
}
.ded-step-desc {
  margin-top: 6px;
  font-size: 16px;
  line-height: 21px;
  color: #164387;
}
.ded-step.is-active .ded-step-desc {
  color: #eaf6ff;
}

body.dark .ded-header h2,
body.dark .ded-subhead,
body.dark .ded-event-title,
body.dark .ded-event-time,
body.dark .ded-kv-row,
body.dark .ded-kv-row .k,
body.dark .ded-step-time,
body.dark .ded-step-desc {
  color: #d8ecff;
}
body.dark .ded-info-card,
body.dark .ded-media-card,
body.dark .ded-flow-card,
body.dark .ded-kv-box {
  background: linear-gradient(180deg, rgba(14, 53, 98, 0.88), rgba(10, 42, 82, 0.85));
  border-color: #1b5a93;
  box-shadow: none;
}
body.dark .ded-search input,
body.dark .ded-search button {
  background: rgba(8, 35, 66, 0.88);
  border-color: #25649e;
  color: #d8ecff;
}
</style>
