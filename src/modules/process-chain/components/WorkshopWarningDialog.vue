<template>
  <el-dialog
    v-model="open"
    class="xt-dialog process-warning-dialog"
    modal-class="process-warning-mask"
    append-to="#stage"
    align-center
    :lock-scroll="false"
    :z-index="90"
    :show-close="false"
    aria-label="预警追踪"
  >
    <template #header="{ titleId }">
      <div class="workshop-warning-heading">
        <img :src="titleMark" alt="" width="26" height="26" />
        <h2 :id="titleId">预警追踪</h2>
        <button class="workshop-warning-close" type="button" aria-label="关闭" @click="open = false">
          <img :src="closeIcon" alt="" />
        </button>
      </div>
    </template>

    <div class="workshop-warning-grid">
      <section>
        <h3 class="workshop-warning-section">预警列表</h3>
        <div class="workshop-warning-card workshop-warning-list">
          <form class="workshop-warning-search" role="search" @submit.prevent="loadPage(1, keyword.trim())">
            <input v-model="keyword" type="text" aria-label="搜索预警" />
            <button type="submit" aria-label="查询预警"></button>
          </form>
          <p v-if="loading" class="workshop-warning-empty" role="status">正在加载预警</p>
          <div v-else-if="error" class="workshop-warning-empty" role="status">
            {{ error }}
            <button v-if="HS_API_ENABLED" type="button" @click="loadPage(page, query)">重试</button>
          </div>
          <div v-else-if="events.length" class="workshop-warning-timeline" aria-label="预警事件">
            <button
              v-for="event in events"
              :key="event.id"
              class="workshop-warning-entry"
              type="button"
              :aria-pressed="selected?.id === event.id"
              @click="selected = event"
            >
              <img :src="eventDot" alt="" width="8" height="8" />
              <time :datetime="event.incidentTime ?? undefined">{{ formatTime(event.incidentTime) }}</time>
              <span :title="event.title">{{ event.title || '摄像头预警' }}</span>
            </button>
          </div>
          <p v-else class="workshop-warning-empty" role="status">{{ query ? '未找到匹配的预警' : '该企业暂无预警' }}</p>
          <div v-if="!loading && !error && totalPages > 1" class="workshop-warning-pages">
            <button type="button" :disabled="page === 1" @click="loadPage(page - 1, query)">上一页</button>
            <span>{{ page }} / {{ totalPages }}</span>
            <button type="button" :disabled="page >= totalPages" @click="loadPage(page + 1, query)">下一页</button>
          </div>
        </div>
      </section>

      <div v-if="selected">
        <section>
          <h3 class="workshop-warning-section">预警描述</h3>
          <div class="workshop-warning-card workshop-warning-description">
            <div><strong>{{ selected.title || '摄像头预警' }}</strong><span class="workshop-warning-company">（{{ selected.locationName || selected.enterpriseName }}）</span></div>
            <p>{{ selected.content || '暂无预警描述' }}</p>
            <div class="workshop-warning-meta">
              <strong>风险等级</strong><span class="workshop-warning-risk" :data-level="selected.riskLv">{{ riskLabel }}</span>
              <span v-if="statusLabel">{{ statusLabel }}</span>
              <time :datetime="selected.incidentTime ?? undefined"><strong>时间：</strong> {{ formatTime(selected.incidentTime) }}</time>
            </div>
          </div>
        </section>
        <section>
          <h3 class="workshop-warning-section">视频及图片</h3>
          <div class="workshop-warning-card workshop-warning-media">
            <video v-if="videoUrl && !videoFailed" :key="videoUrl" :src="videoUrl" controls preload="metadata" playsinline @error="videoFailed = true" />
            <img v-if="imageUrl && !imageFailed" :key="imageUrl" :src="imageUrl" alt="预警抓拍图片" @error="imageFailed = true" />
            <p v-if="!imageUrl && !videoUrl" class="workshop-warning-empty" role="status">
              暂无视频或图片
            </p>
          </div>
        </section>
      </div>
    </div>
  </el-dialog>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { HS_API_ENABLED } from '@/api/hs-api'
import { getEnterpriseEvents, type EnterpriseEvent } from '@/api/modules/enterprise-events'
import titleMark from '@/assets/image/topic/process/warning/title-mark.svg'
import closeIcon from '@/assets/image/topic/process/warning/close.svg'
import eventDot from '@/assets/image/topic/process/warning/event-dot.svg'

const open = defineModel<boolean>({ required: true })
const props = defineProps<{ companyName: string }>()
const pageSize = 20
const keyword = ref('')
const query = ref('')
const page = ref(1)
const total = ref(0)
const events = ref<EnterpriseEvent[]>([])
const selected = ref<EnterpriseEvent | null>(null)
const loading = ref(false)
const error = ref('')
const totalPages = computed(() => Math.ceil(total.value / pageSize))
let requestId = 0

const riskLabel = computed(() => ['未知', '红', '橙', '黄', '蓝'][selected.value?.riskLv ?? 0] ?? '未知')
const statusLabel = computed(() => ['', '待签收', '处置中', '已回告', '已归档'][selected.value?.eventStatus ?? 0])

function formatTime(value?: string | null) {
  return value?.replace('T', ' ').slice(0, 19) || '时间未知'
}

// 附件由事件接口提供，抓拍地址优先，识别到视频文件时交给播放器。
function mediaUrl(value?: string | null) {
  const url = value?.trim() ?? ''
  return /^https?:\/\/[^\s]+$/i.test(url) ? url : ''
}

const attachment = computed(() => mediaUrl(selected.value?.fileUrls))
const videoUrl = computed(() => /\.(mp4|webm|ogg|mov)(?:[?#]|$)/i.test(attachment.value) ? attachment.value : '')
const imageUrl = computed(() => mediaUrl(selected.value?.picUrl) || (videoUrl.value ? '' : attachment.value))
const videoFailed = ref(false)
const imageFailed = ref(false)
watch(selected, () => {
  videoFailed.value = false
  imageFailed.value = false
})

async function loadPage(nextPage: number, search: string) {
  const id = ++requestId
  page.value = nextPage
  query.value = search
  events.value = []
  selected.value = null
  total.value = 0
  error.value = HS_API_ENABLED ? '' : '预警接口未启用'
  if (!HS_API_ENABLED) return

  loading.value = true
  try {
    const result = await getEnterpriseEvents(props.companyName, nextPage, pageSize, search)
    // 快速翻页、搜索或关闭时，只接收最后一次查询的结果。
    if (id !== requestId || !open.value) return
    events.value = result.list
    selected.value = result.list[0] ?? null
    total.value = result.total
  } catch {
    if (id === requestId && open.value) error.value = '预警加载失败，请重试'
  } finally {
    if (id === requestId) loading.value = false
  }
}

watch(open, visible => {
  if (!visible) {
    requestId += 1
    return
  }
  keyword.value = ''
  void loadPage(1, '')
}, { immediate: true })
</script>

<style src="./workshop-warning-dialog.css"></style>
