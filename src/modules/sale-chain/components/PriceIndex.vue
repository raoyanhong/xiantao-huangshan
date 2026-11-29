<template>
  <div class="cp-pidx">
    <div class="cp-pidx-head">
      <img class="cp-pidx-ico" :src="trendIcon" alt="" />
      <b class="cp-pidx-title">价格指数</b>
      <em class="cp-pidx-hint">规格 大/中/小 · 各批发市场 · 元/斤</em>
    </div>

    <div ref="view" class="cp-pidx-view" @mouseenter="pause" @mouseleave="resume">
      <div ref="track" class="cp-pidx-track">
        <div v-for="copy in copies" :key="copy" class="cp-pidx-copy" :aria-hidden="copy > 1 ? 'true' : undefined">
          <div
            v-for="card in cards"
            :key="`${copy}-${card.key}`"
            class="cp-pidx-card"
          >
            <div class="cp-pidx-name">
              <span class="cp-pidx-spec" :class="card.specKey">规格·{{ card.spec }}</span>
              <span class="cp-pidx-mkt" :title="card.marketFull">{{ card.market }}</span>
            </div>
            <div class="cp-pidx-num">
              <i class="cp-pidx-cur" aria-hidden="true">¥</i>
              <b class="cp-pidx-val">{{ card.value }}</b>
              <em class="cp-pidx-chg" :class="card.tone">{{ card.changeText }}</em>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import trendIcon from '@/assets/image/home/icon_transparent_13.png'
import type { PriceTickerItem } from '@/modules/brand/types'

const props = defineProps<{
  items: PriceTickerItem[]
}>()

/** 匀速位移速度（px/秒） */
const SPEED = 25
/** 卡片间距，与样式中的 gap 保持一致 */
const GAP = 8

const view = ref<HTMLElement>()
const track = ref<HTMLElement>()
const copies = ref(1)

let raf = 0
let lastTs = 0
let offset = 0
let loopWidth = 0
let observer: ResizeObserver | undefined

interface PriceCard {
  key: string
  spec: string
  specKey: PriceTickerItem['specKey']
  market: string
  marketFull: string
  value: string
  changeText: string
  tone: 'up' | 'dn' | 'z'
}

const cards = computed<PriceCard[]>(() =>
  props.items.map((row, index) => {
    const tone: PriceCard['tone'] = row.changePct > 0.001 ? 'up' : row.changePct < -0.001 ? 'dn' : 'z'
    return {
      key: `${row.market}-${row.spec}-${index}`,
      spec: row.spec,
      specKey: row.specKey,
      market: row.market,
      marketFull: row.marketFull,
      value: row.price.toFixed(2),
      changeText:
        tone === 'up'
          ? `▲${row.changePct.toFixed(2)}%`
          : tone === 'dn'
            ? `▼${Math.abs(row.changePct).toFixed(2)}%`
            : '—',
      tone,
    }
  }),
)

function tick(ts: number) {
  if (!lastTs) lastTs = ts
  const delta = Math.min(ts - lastTs, 64)
  lastTs = ts
  offset += (SPEED * delta) / 1000
  if (offset >= loopWidth) offset -= loopWidth
  if (track.value) track.value.style.transform = `translate3d(${-offset}px, 0, 0)`
  raf = requestAnimationFrame(tick)
}

function start() {
  if (raf || copies.value < 2) return
  lastTs = 0
  raf = requestAnimationFrame(tick)
}

function stop() {
  if (raf) cancelAnimationFrame(raf)
  raf = 0
  lastTs = 0
}

function pause() {
  stop()
}

function resume() {
  start()
}

/** 量一份卡片的宽度：能完整放进面板就平铺，放不下才复制一份并循环滚动 */
function measure() {
  const viewEl = view.value
  const trackEl = track.value
  if (!viewEl || !trackEl) return
  const copy = trackEl.firstElementChild as HTMLElement | null
  if (!copy) {
    copies.value = 1
    stop()
    return
  }

  const copyWidth = copy.scrollWidth
  const needScroll = cards.value.length > 0 && copyWidth > viewEl.clientWidth
  const target = needScroll ? 2 : 1
  if (copies.value !== target) {
    copies.value = target
    void nextTick(measure)
    return
  }

  loopWidth = copyWidth + GAP
  if (!needScroll) {
    offset = 0
    stop()
    trackEl.style.transform = ''
    return
  }
  start()
}

watch(cards, () => {
  offset = 0
  if (track.value) track.value.style.transform = ''
  void nextTick(measure)
})

onMounted(() => {
  void nextTick(measure)
  if (view.value && typeof ResizeObserver !== 'undefined') {
    observer = new ResizeObserver(() => measure())
    observer.observe(view.value)
  }
})

onBeforeUnmount(() => {
  stop()
  observer?.disconnect()
  observer = undefined
})
</script>

<style scoped>
.cp-pidx {
  display: flex;
  flex: none;
  flex-direction: column;
  gap: 8px;
}
.cp-pidx-head {
  display: flex;
  align-items: center;
  gap: 7px;
  height: 28px;
  min-width: 0;
}
.cp-pidx-ico {
  flex: none;
  width: 20px;
  height: 20px;
  object-fit: contain;
}
.cp-pidx-title {
  flex: none;
  font-size: 17px;
  font-weight: 800;
  line-height: 28px;
  color: var(--bc-ink, var(--brand));
  letter-spacing: 0.5px;
  white-space: nowrap;
}
.cp-pidx-hint {
  flex: 1 1 auto;
  min-width: 0;
  overflow: hidden;
  font-style: normal;
  font-size: 13px;
  color: var(--bc-sub, var(--gray));
  text-align: right;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.cp-pidx-view {
  overflow: hidden;
}
.cp-pidx-track {
  display: flex;
  gap: 8px;
  width: max-content;
  padding-left: 4px;
  will-change: transform;
}
.cp-pidx-copy {
  display: flex;
  flex: none;
  gap: 8px;
}
.cp-pidx-card {
  display: flex;
  flex: none;
  flex-direction: column;
  gap: 1px;
  width: 122px;
  min-width: 0;
  padding: 6px 8px;
  background: #FFFFFF;
  border: 1px solid #8FC7E899;
  border-radius: 6px;
}
.cp-pidx-name {
  display: flex;
  align-items: center;
  gap: 4px;
  overflow: hidden;
  line-height: 16px;
}
.cp-pidx-spec {
  flex: none;
  padding: 0 3px;
  font-size: 9.5px;
  font-weight: 700;
  line-height: 14px;
  color: #FFFFFF;
  white-space: nowrap;
  border-radius: 3px;
}
.cp-pidx-spec.s1 {
  background: #0A4F8A;
}
.cp-pidx-spec.s2 {
  background: #00A399;
}
.cp-pidx-spec.s3 {
  background: #D98A00;
}
.cp-pidx-mkt {
  min-width: 0;
  overflow: hidden;
  font-size: 12px;
  font-weight: 400;
  color: var(--brand);
  text-overflow: ellipsis;
  white-space: nowrap;
}
.cp-pidx-num {
  display: flex;
  align-items: baseline;
  gap: 2px;
  min-width: 0;
}
.cp-pidx-cur {
  flex: none;
  font-style: normal;
  font-size: 11px;
  line-height: 14px;
  color: var(--sub);
}
.cp-pidx-val {
  font-family: "Microsoft YaHei", "PingFang SC", sans-serif;
  font-size: 19px;
  font-weight: 800;
  line-height: 22px;
  color: var(--brand);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
.cp-pidx-chg {
  flex: none;
  margin-left: auto;
  font-style: normal;
  font-size: 11px;
  font-weight: 700;
  line-height: 14px;
  white-space: nowrap;
}
.cp-pidx-chg.up {
  color: var(--red);
}
.cp-pidx-chg.dn {
  color: var(--green);
}
.cp-pidx-chg.z {
  color: var(--gray);
}
body.dark .cp-pidx-spec.s1 {
  background: #2E86D8;
}
body.dark .cp-pidx-spec.s2 {
  background: #00B7AC;
}
body.dark .cp-pidx-spec.s3 {
  color: #3A2600;
  background: #E8A23A;
}
body.dark .cp-pidx-card {
  background: #0A2A52CC;
  border-color: #1B5A93;
}
body.dark .cp-pidx-val {
  color: #4FC3F7;
}
</style>
