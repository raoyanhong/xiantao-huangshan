<template>
  <div ref="root" class="base-chart">
    <div ref="host" class="base-chart-host" />
    <div v-if="loading || empty" class="base-chart-mask">
      {{ loading ? '加载中…' : emptyText }}
    </div>
  </div>
</template>

<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { init, type EChartsType } from 'echarts/core'
import type { EChartsOption } from 'echarts'
import './echarts'

const props = withDefaults(defineProps<{
  option: EChartsOption
  loading?: boolean
  empty?: boolean
  emptyText?: string
}>(), {
  loading: false,
  empty: false,
  emptyText: '暂无数据',
})

const root = ref<HTMLElement>()
const host = ref<HTMLElement>()
let chart: EChartsType | undefined
let resizeObserver: ResizeObserver | undefined
let themeObserver: MutationObserver | undefined

const FONT = 'Bebas, "Microsoft YaHei", "PingFang SC", sans-serif'

/** 统一的大屏图表底色，颜色全部走 CSS 变量，深浅色切换时由 apply() 重新取色 */
const BASE_OPTION: EChartsOption = {
  backgroundColor: 'transparent',
  animationDuration: 480,
  animationEasing: 'cubicOut',
  textStyle: { fontFamily: FONT, fontSize: 12.5, color: 'var(--sub)' },
  grid: { left: 2, right: 8, top: 16, bottom: 2, containLabel: true },
  tooltip: {
    trigger: 'axis',
    backgroundColor: 'var(--edge)',
    borderColor: 'var(--line)',
    borderWidth: 1,
    padding: [4, 8],
    textStyle: { color: 'var(--ink)', fontSize: 13, fontFamily: FONT },
    extraCssText: 'border-radius:6px;box-shadow:0 6px 16px rgba(10,79,138,.22);',
  },
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return Object.prototype.toString.call(value) === '[object Object]'
}

function mergeOption(base: Record<string, unknown>, patch: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = { ...base }
  Object.entries(patch).forEach(([key, value]) => {
    if (value === undefined) return
    const prev = out[key]
    out[key] = isPlainObject(prev) && isPlainObject(value) ? mergeOption(prev, value) : value
  })
  return out
}

const VAR_RE = /var\(\s*(--[\w-]+)\s*(?:,\s*([^)]*))?\)/g

/** ECharts 读不到 CSS 变量，这里递归把 var(--x) 换成当前主题的实际色值 */
function resolveVars(value: unknown, styles: CSSStyleDeclaration): unknown {
  if (typeof value === 'string') {
    if (!value.includes('var(')) return value
    return value.replace(VAR_RE, (_match, name: string, fallback: string | undefined) => {
      const resolved = styles.getPropertyValue(name).trim()
      return resolved || (fallback ?? '').trim()
    })
  }
  if (Array.isArray(value)) return value.map(item => resolveVars(item, styles))
  if (isPlainObject(value)) {
    const out: Record<string, unknown> = {}
    Object.entries(value).forEach(([key, item]) => {
      out[key] = resolveVars(item, styles)
    })
    return out
  }
  return value
}

function apply() {
  if (!chart) return
  if (props.empty && !props.loading) {
    chart.clear()
    return
  }
  const styles = getComputedStyle(document.body)
  const merged = mergeOption(BASE_OPTION as Record<string, unknown>, props.option as Record<string, unknown>)
  chart.setOption(resolveVars(merged, styles) as EChartsOption, { notMerge: true })
}

function resize() {
  if (!chart) return
  chart.resize()
}

onMounted(() => {
  if (!host.value) return
  chart = init(host.value, undefined, { renderer: 'canvas' })
  apply()
  nextTick(resize)

  resizeObserver = new ResizeObserver(() => resize())
  if (root.value) resizeObserver.observe(root.value)

  themeObserver = new MutationObserver(() => {
    // 等 body.dark 的变量落到计算样式后再重绘
    requestAnimationFrame(apply)
  })
  themeObserver.observe(document.body, { attributes: true, attributeFilter: ['class', 'style'] })

  window.addEventListener('resize', resize)
})

watch(
  () => props.option,
  () => nextTick(apply),
  { deep: true },
)

watch(
  () => [props.empty, props.loading],
  () => nextTick(() => {
    apply()
    resize()
  }),
)

onBeforeUnmount(() => {
  resizeObserver?.disconnect()
  themeObserver?.disconnect()
  window.removeEventListener('resize', resize)
  chart?.dispose()
  chart = undefined
})

defineExpose({ resize })
</script>

<style scoped>
.base-chart {
  position: relative;
  width: 100%;
  height: 100%;
  min-width: 0;
  min-height: 0;
}
.base-chart-host {
  width: 100%;
  height: 100%;
  min-height: 0;
}
.base-chart-mask {
  position: absolute;
  inset: 0;
  display: grid;
  place-content: center;
  font-size: 11px;
  line-height: 15px;
  color: var(--sub);
  background: color-mix(in srgb, var(--edge) 55%, transparent);
  border-radius: 4px;
  pointer-events: none;
}
</style>
