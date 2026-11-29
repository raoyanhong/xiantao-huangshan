<template>
  <div
    id="drawer"
    ref="rootEl"
    class="side-panel"
    :class="{ 'cp-drawer-overlay': overlay }"
    :style="{ '--sp-panel-bg': `url(${resolvedBackground})` }"
    tabindex="-1"
  >
    <header class="sp-head">
      <img class="sp-mark" :src="resolvedTitleIcon" alt="" aria-hidden="true" />
      <h2 class="sp-title">{{ title }}</h2>
      <div v-if="$slots['header-extra']" class="sp-head-extra">
        <slot name="header-extra" />
      </div>
      <button
        class="sp-close"
        type="button"
        title="关闭"
        aria-label="关闭"
        @click="emit('close')"
      >
        <img :src="resolvedCloseIcon" alt="" aria-hidden="true" />
      </button>
    </header>

    <div class="sp-body" :class="bodyClass" :style="bodyStyle">
      <slot />
    </div>

    <footer v-if="$slots.footer" class="sp-foot">
      <slot name="footer" />
    </footer>

    <!-- 弹框 / 灯箱挂在这里：既在面板 DOM 内，又不被滚动 body 裁剪 -->
    <slot name="after" />
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import defaultTitleIcon from '@/assets/image/farm/farmer-drawer-title.png'
import defaultBackground from '@/assets/image/farm/farmer-drawer-bg.png'
import defaultCloseIcon from '@/assets/image/farm/icon-close.png'

/**
 * 右侧浮层通用外壳：养殖会员列表 / 会员详情共用。
 * 统一切图背景、菱形标题标识、关闭按钮、可滚动 body 与可选底部工具条。
 * 内容样式由各业务组件通过 bodyClass / bodyStyle 定制，避免外壳重复实现。
 */
const props = withDefaults(
  defineProps<{
    /** 头部标题：列表为「养殖会员列表」，详情为会员姓名 */
    title: string
    /** 头部菱形标识，默认使用项目统一标题切图 */
    titleIcon?: string
    /** 面板浅蓝渐变背景切图（400×944） */
    backgroundImage?: string
    /** 关闭按钮切图 */
    closeIcon?: string
    /** 是否应用专题页右侧定位（right/top/bottom/width + 层级） */
    overlay?: boolean
    /** 追加到滚动区，供业务组件覆写布局 */
    bodyClass?: string
    /** 滚动区内联样式，可注入 --sp-body-padding 等 CSS 变量 */
    bodyStyle?: Record<string, string>
  }>(),
  {
    titleIcon: '',
    backgroundImage: '',
    closeIcon: '',
    overlay: false,
    bodyClass: '',
  },
)

const emit = defineEmits<{ close: [] }>()

const resolvedTitleIcon = computed(() => props.titleIcon || defaultTitleIcon)
const resolvedBackground = computed(() => props.backgroundImage || defaultBackground)
const resolvedCloseIcon = computed(() => props.closeIcon || defaultCloseIcon)

const rootEl = ref<HTMLElement | null>(null)
/** 供详情组件在关闭照片灯箱后把焦点还给面板 */
defineExpose({ focus: () => rootEl.value?.focus() })
</script>

<style scoped>
#drawer.side-panel {
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background-color: #e2f2fe;
  background-image:
    var(--sp-panel-bg),
    radial-gradient(120% 34% at 50% 0%, #c9e6fc 0%, #e2f2fe 52%, #eaf7ff 100%),
    linear-gradient(180deg, #e8f5ff 0%, #d9eefc 100%);
  background-repeat: no-repeat;
  background-size: 100% 100%;
  border: 1px solid #ffffff;
  border-radius: 10px;
  box-shadow: 0 12px 34px #0a4f8a38, inset 0 0 0 1px #ffffffb3;
  clip-path: none;
  color: #164387;
  font-size: 14.5px;
}

/* 头部：菱形标识 + 标题 + 关闭 */
.sp-head {
  /* 全局 header{position:absolute} 会命中这里，必须复位为普通流，否则头部会与下方内容重叠 */
  position: relative;
  inset: auto;
  z-index: 2;
  display: flex;
  flex: none;
  align-items: center;
  gap: 10px;
  height: 58px;
  padding: 0 14px 0 16px;
  background: linear-gradient(180deg, #d7ecfdc7, #eaf6ff26);
}
.sp-mark {
  display: block;
  flex: none;
  width: 26px;
  height: 26px;
  object-fit: contain;
}
.sp-title {
  margin: 0;
  font-size: 16px;
  font-weight: 700;
  line-height: 16px;
  color: #164387;
}
.sp-head-extra {
  display: inline-flex;
  flex: none;
  align-items: center;
  gap: 6px;
}
.sp-close {
  display: grid;
  flex: none;
  place-items: center;
  width: 30px;
  height: 30px;
  margin-left: auto;
  padding: 0;
  border: 0;
  border-radius: 50%;
  background: transparent;
  cursor: pointer;
  transition: background 0.15s;
}
.sp-close img {
  display: block;
  width: 13px;
  height: 13px;
  object-fit: contain;
}
.sp-close:hover {
  background: #ffffff99;
}
.sp-close:focus-visible {
  outline: 2px solid #2471f7;
  outline-offset: 1px;
}

/* 滚动内容区：内边距由业务侧通过 --sp-body-padding 覆写 */
.sp-body {
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
  padding: var(--sp-body-padding, 12px 16px 16px);
  scrollbar-width: thin;
  scrollbar-color: #8fc7e899 transparent;
}
.sp-body::-webkit-scrollbar {
  width: 5px;
}
.sp-body::-webkit-scrollbar-thumb {
  border-radius: 3px;
  background: #8fc7e899;
}
.sp-body::-webkit-scrollbar-track {
  background: transparent;
}
.sp-foot {
  flex: none;
}
</style>

<style>
/* 深色主题：只管外壳，业务内容仍由各面板自己的 body.dark 规则负责 */
body.dark #drawer.side-panel {
  background:
    radial-gradient(120% 34% at 50% 0%, #0e3f73 0%, #0b2e57 55%, #061c3b 100%),
    linear-gradient(180deg, #0b2e57 0%, #061c3b 100%);
  border-color: #1b5a93;
  color: #d8ecff;
  box-shadow: 0 12px 34px #00000059, inset 0 0 0 1px #1b5a93;
}
body.dark #drawer .sp-head {
  background: linear-gradient(180deg, #0e3f73, #0b2e5700);
}
body.dark #drawer .sp-title {
  color: #eaf7ff;
}
body.dark #drawer .sp-close {
  opacity: 0.85;
}
body.dark #drawer .sp-close:hover {
  background: #ffffff14;
  opacity: 1;
}
</style>
