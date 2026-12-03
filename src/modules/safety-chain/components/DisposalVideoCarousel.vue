<template>
  <div class="ded-video-carousel" role="tabpanel" :aria-label="label">
    <button class="ded-video-arrow" type="button" aria-label="向左切换视频" :disabled="!canTurn" @click="turn(-1)">
      <span aria-hidden="true">‹</span>
    </button>
    <div class="ded-video-viewport">
      <TransitionGroup :name="direction === 1 ? 'ded-video-next' : 'ded-video-prev'" @before-leave="pauseVideo">
        <figure v-for="{ video, position, slot, index } in visibleVideos" :key="position" class="ded-video-tile" :style="{ '--slot': slot }">
          <video
            :src="video.src"
            :aria-label="`无人机历史视频 ${index + 1}`"
            controls
            muted
            autoplay
            loop
            playsinline
          />
          <figcaption>
            <time v-if="video.date" :datetime="video.date">{{ formatDate(video.date) }}</time>
            <span v-else>—</span>
          </figcaption>
        </figure>
      </TransitionGroup>
    </div>
    <button class="ded-video-arrow" type="button" aria-label="向右切换视频" :disabled="!canTurn" @click="turn(1)">
      <span aria-hidden="true">›</span>
    </button>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import type { DisposalVideo } from '../disposal-videos'

const props = defineProps<{
  videos: readonly DisposalVideo[]
  label: string
}>()

const firstPosition = ref(0)
const direction = ref<1 | -1>(1)
const canTurn = computed(() => props.videos.length > 1)
const visibleVideos = computed(() => {
  const count = props.videos.length
  // 用连续位置保留仍在窗口中的视频节点，实际素材下标首尾相接。
  return Array.from({ length: Math.min(2, count) }, (_, slot) => {
    const position = firstPosition.value + slot
    const index = ((position % count) + count) % count
    return { video: props.videos[index]!, position, slot, index }
  })
})

function turn(step: 1 | -1) {
  if (!canTurn.value) return
  direction.value = step
  firstPosition.value += step
}

function pauseVideo(element: Element) {
  // 滑出中的视频立即停止播放，并退出键盘焦点顺序。
  element.setAttribute('inert', '')
  element.querySelector('video')?.pause()
}

function formatDate(date: string) {
  const [year, month, day] = date.split('-')
  return `${year}年${Number(month)}月${Number(day)}日`
}
</script>

<style scoped>
.ded-video-carousel {
  flex: 1;
  min-height: 0;
  display: grid;
  grid-template-columns: 28px minmax(0, 1fr) 28px;
  align-items: center;
  gap: 8px;
  color: #164387;
}
.ded-video-viewport {
  position: relative;
  align-self: stretch;
  overflow: hidden;
}
.ded-video-tile {
  position: absolute;
  inset-block: 0;
  left: 0;
  width: calc((100% - 8px) / 2);
  margin: 0;
  display: grid;
  grid-template-rows: minmax(0, 1fr) 20px;
  gap: 4px;
  text-align: center;
  transform: translateX(calc(var(--slot) * (100% + 8px)));
  transition: transform 240ms ease;
}
.ded-video-tile video {
  display: block;
  width: 100%;
  height: 100%;
  min-height: 0;
  border: 1px solid #a9d2f1;
  border-radius: 4px;
  background: #14263d;
  object-fit: contain;
}
.ded-video-tile figcaption {
  font-size: 13px;
  line-height: 20px;
}
.ded-video-arrow {
  display: grid;
  place-items: center;
  width: 28px;
  height: 36px;
  padding: 0;
  border: 1px solid #a9d2f1;
  border-radius: 4px;
  background: #eef7ff;
  color: inherit;
  font-size: 25px;
  line-height: 1;
  cursor: pointer;
}
.ded-video-arrow:hover:not(:disabled),
.ded-video-arrow:focus-visible {
  border-color: #2371f7;
}
.ded-video-arrow:disabled {
  opacity: 0.52;
  cursor: default;
}
.ded-video-next-enter-from,
.ded-video-prev-leave-to {
  transform: translateX(calc(200% + 16px));
}
.ded-video-prev-enter-from,
.ded-video-next-leave-to {
  transform: translateX(calc(-100% - 8px));
}
@media (prefers-reduced-motion: reduce) {
  .ded-video-tile {
    transition: none;
  }
}
body.dark .ded-video-carousel {
  color: #d8ecff;
}
body.dark .ded-video-arrow {
  border-color: #326395;
  background: #103865;
}
</style>
