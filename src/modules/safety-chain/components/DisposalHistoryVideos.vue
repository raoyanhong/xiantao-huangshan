<template>
  <div v-show="active" class="ded-history-videos">
    <DisposalVideoCarousel v-if="active && videos?.length" :videos="videos" :label="label" />
    <div v-else class="ded-history-state" role="status">
      <span v-if="!error">{{ videos ? '暂无无人机历史视频' : '正在加载无人机历史视频…' }}</span>
      <button v-if="error" class="cp-video-tab" type="button" @click="load">重试</button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, ref, watch } from 'vue'
import { getDisposalHistoryVideos, type DisposalVideo } from '../disposal-videos'
import DisposalVideoCarousel from './DisposalVideoCarousel.vue'

const props = defineProps<{ active: boolean; label: string }>()
const videos = ref<DisposalVideo[]>()
const error = ref(false)
let request: AbortController | undefined

async function load() {
  if (request || videos.value) return
  const current = new AbortController()
  request = current
  error.value = false
  try {
    const result = await getDisposalHistoryVideos(current.signal)
    if (!current.signal.aborted) videos.value = result
  } catch {
    if (!current.signal.aborted) error.value = true
  } finally {
    request = undefined
  }
}

// 同次弹窗保留抽取结果，切走时卸载播放器，关闭时取消待完成的请求。
watch(() => props.active, active => {
  if (active && !error.value) void load()
}, { immediate: true })
onBeforeUnmount(() => request?.abort())
</script>

<style scoped>
.ded-history-videos {
  display: flex;
  flex: 1;
  min-height: 0;
}

.ded-history-state {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  width: 100%;
  color: inherit;
  font-size: 13px;
}
</style>
