<template>
  <div class="cp-prodbox">
    <div ref="wrapRef" class="cp-prodwrap">
      <div ref="trackRef" class="cp-prodtrack">
        <div v-for="(product, index) in doubled" :key="index" class="cp-prodcard" :title="`第 ${(index % products.length) + 1} 类｜${product.name}`">
          <img class="cp-prodimg" :src="resolveProductImage(product.imageKey)" :alt="product.name" />
          <em>{{ product.name }}</em>
        </div>
      </div>
    </div>
    <div class="cp-prodbar">
      <i v-for="(product, index) in products" :key="product.imageKey" :class="{ on: index === activeIndex }" :title="product.name" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { resolveProductImage } from '../assets'
import type { ProcessProduct } from '../types'

const props = defineProps<{
  products: ProcessProduct[]
}>()

const wrapRef = ref<HTMLElement | null>(null)
const trackRef = ref<HTMLElement | null>(null)
const activeIndex = ref(0)

const doubled = computed(() => [...props.products, ...props.products])

let index = 0
let tickTimer: number | undefined
let resetTimer: number | undefined
const alignTimers: number[] = []

/** 从真实卡片布局量取步长，避免全局 scale() 影响 */
function stepOf(track: HTMLElement) {
  return track.children.length > 1
    ? (track.children[1] as HTMLElement).offsetLeft - (track.children[0] as HTMLElement).offsetLeft
    : 0
}

function spanOf(track: HTMLElement) {
  const step = stepOf(track)
  if (!step) return 0
  return step * 2 + (track.children[0] as HTMLElement).offsetWidth
}

function realign() {
  const wrap = wrapRef.value
  const track = trackRef.value
  if (!wrap || !track) return
  const step = stepOf(track)
  const span = spanOf(track)
  if (!step || !span) return
  wrap.style.width = `${span}px`
  track.style.transition = 'none'
  track.style.transform = `translateX(-${index * step}px)`
}

function tick() {
  const wrap = wrapRef.value
  const track = trackRef.value
  if (!wrap || !track) return
  const box = wrap.closest('.cp-prodbox')
  if (box?.matches(':hover')) {
    tickTimer = window.setTimeout(tick, 600)
    return
  }
  const step = stepOf(track)
  if (!step) {
    tickTimer = window.setTimeout(tick, 600)
    return
  }
  const span = step * 2 + (track.children[0] as HTMLElement).offsetWidth
  if (wrap.style.width !== `${span}px`) wrap.style.width = `${span}px`
  index += 1
  track.style.transition = 'transform .7s ease-in-out'
  track.style.transform = `translateX(-${index * step}px)`
  activeIndex.value = index % props.products.length
  if (index >= props.products.length) {
    resetTimer = window.setTimeout(() => {
      const current = trackRef.value
      if (current) {
        current.style.transition = 'none'
        current.style.transform = 'translateX(0)'
      }
      index = 0
      activeIndex.value = 0
    }, 760)
  }
  tickTimer = window.setTimeout(tick, 2800)
}

onMounted(async () => {
  await nextTick()
  const wrap = wrapRef.value
  const track = trackRef.value
  if (!wrap || !track) return
  const span = spanOf(track)
  if (span) wrap.style.width = `${span}px`
  // 首帧实拍图未完成布局时步长偏小，前几帧重新对齐
  ;[120, 420, 900, 1600].forEach(delay => alignTimers.push(window.setTimeout(realign, delay)))
  tickTimer = window.setTimeout(tick, 1500)
})

onBeforeUnmount(() => {
  window.clearTimeout(tickTimer)
  window.clearTimeout(resetTimer)
  alignTimers.forEach(window.clearTimeout)
})
</script>
