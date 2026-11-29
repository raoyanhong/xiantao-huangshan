<template>
  <div ref="scrollRef" class="cp-exscroll">
    <div class="cp-extrack">
      <div v-for="(expert, index) in loopExperts" :key="index" class="cp-ex">
        <div
          class="cp-ex-av"
          :class="expert.avatar ? 'has-img' : `ea${index % props.experts.length}`"
          :style="expert.avatar ? { backgroundImage: `url(${avatarUrl(expert.avatar)})` } : undefined"
          :title="expert.name"
        />
        <div class="cp-ex-m">
          <div class="cp-ex-n">
            <span class="nm">{{ expert.name }}</span>
            <span class="cp-ex-k" :class="categoryClass(expert.category)">{{ expert.category }}</span>
            <button
              class="cp-ex-c"
              type="button"
              title="专家咨询入口（演示环境待接入）"
              @click="emit('consult', expert.name)"
            >
              专家咨询
            </button>
          </div>
          <div class="cp-ex-t" :title="expert.title">{{ expert.title }}</div>
          <div class="cp-ex-d" :title="expert.description">{{ expert.description }}</div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { env } from '@/config/env'
import { startVerticalStepScroll } from '@/composables/useVerticalStepScroll'
import type { Expert } from '../types'

/** mock 里的头像为站内绝对路径（/experts/...），按部署目录补前缀，兼容子路径部署 */
function avatarUrl(path: string): string {
  return path.startsWith('/') ? `${env.baseUrl}${path.slice(1)}` : path
}

const props = defineProps<{
  experts: Expert[]
}>()

const emit = defineEmits<{
  consult: [name: string]
}>()

const scrollRef = ref<HTMLElement | null>(null)
let stopScroll: (() => void) | undefined

/** 轨道内放两份相同内容，滚动一份后无缝归零（一屏显示 2 张卡片） */
const loopExperts = computed(() => [...props.experts, ...props.experts])

function categoryClass(category: string) {
  if (category === '院士专家') return 'acad'
  if (category === '院所专家') return 'inst'
  if (category === '省级专家') return 'prov'
  return 'city'
}

onMounted(async () => {
  await nextTick()
  if (scrollRef.value) stopScroll = startVerticalStepScroll(scrollRef.value, 4400, 3000)
})

onBeforeUnmount(() => stopScroll?.())
</script>
