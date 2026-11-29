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
          <form class="workshop-warning-search" role="search" @submit.prevent="query = keyword.trim()">
            <input v-model="keyword" type="text" aria-label="搜索预警" />
            <button type="submit" aria-label="查询预警"></button>
          </form>
          <div v-if="matches" class="workshop-warning-timeline">
            <article class="workshop-warning-entry">
              <img :src="eventDot" alt="" width="8" height="8" />
              <time :datetime="eventDateTime">{{ eventTime }}</time>
              <span>抽烟预警</span>
            </article>
          </div>
          <p v-else class="workshop-warning-empty" role="status">未找到匹配的预警</p>
        </div>
      </section>

      <div v-if="matches">
        <section>
          <h3 class="workshop-warning-section">预警描述</h3>
          <div class="workshop-warning-card workshop-warning-description">
            <div><strong>{{ eventTitle }}</strong><span class="workshop-warning-company">（{{ company }}）</span></div>
            <p>监控在允泰坊车间1的生产设备旁识别到疑似吸烟行为。车间内烟灰可能污染设备台面及食品生产环境，烟头也存在消防隐患。建议核查现场录像，确认后及时处置，并检查车间禁烟标识及巡查记录。</p>
            <div class="workshop-warning-meta">
              <strong>风险等级</strong><span class="workshop-warning-risk">中</span>
              <time :datetime="eventDateTime"><strong>时间：</strong> {{ eventTime }}</time>
            </div>
          </div>
        </section>
        <section>
          <h3 class="workshop-warning-section">视频及图片</h3>
          <div class="workshop-warning-card workshop-warning-media">
            <img :src="workshopImage" alt="允泰坊车间1监控截图，画面标出了疑似吸烟位置" />
          </div>
        </section>
      </div>
    </div>
  </el-dialog>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import titleMark from '@/assets/image/topic/process/warning/title-mark.svg'
import closeIcon from '@/assets/image/topic/process/warning/close.svg'
import eventDot from '@/assets/image/topic/process/warning/event-dot.svg'
import workshopImage from '@/assets/image/topic/process/warning/workshop-smoking.jpg'

const open = defineModel<boolean>({ required: true })
const keyword = ref('')
const query = ref('')

// 事件时间与点位来自监控告警截图，说明文字按车间场景拟写。
const eventDateTime = '2026-11-27T17:35:44'
const eventTime = eventDateTime.replace('T', ' ')
const eventTitle = '吸烟视频检测事件'
const company = '湖北允泰坊食品有限公司'
const matches = computed(() => `${eventTime} ${eventTitle} ${company} 抽烟预警 允泰坊车间1`.includes(query.value))

watch(open, visible => {
  if (visible) {
    keyword.value = ''
    query.value = ''
  }
})
</script>

<style src="./workshop-warning-dialog.css"></style>
