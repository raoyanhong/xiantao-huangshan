<template>
  <!-- 底部弧形横幅与标语：铺满舞台，层级低于两侧面板，避免遮挡面板底部内容 -->
  <div v-if="!LEGACY_ARC_LAYOUT" class="dock-decor" aria-hidden="true">
    <img class="dock-banner" :src="bottomBanner" alt="" />
    <span class="dock-slogan">沔水仙鳝&nbsp;鳝行天下</span>
  </div>

  <nav
    ref="navRef"
    class="cockpit-bottom-nav"
    :class="LEGACY_ARC_LAYOUT ? 'nav-arc-legacy' : 'nav-bottom'"
    :style="!LEGACY_ARC_LAYOUT && navStyle ? navStyle : undefined"
    aria-label="底部业务导航"
  >
    <!-- 旧版弧形轮播导航：保留结构与样式以便回退，将 LEGACY_ARC_LAYOUT 置 true 即可恢复 -->
    <template v-if="LEGACY_ARC_LAYOUT">
      <div class="nav-background" :style="{ backgroundImage: `url(${dockBg})` }"></div>
      <div class="nav-carousel">
        <div class="nav-items">
          <button
            v-for="(segment, slot) in segments"
            :key="segment.k"
            type="button"
            class="nav-item"
            :class="{ active: active === segment.k }"
            :style="{ '--slot': slot }"
            :title="segment.n"
            :aria-pressed="active === segment.k"
            @click="goTopic(segment.k)"
          >
            {{ segment.n }}
          </button>
        </div>
      </div>
    </template>

    <!-- 横排底部导航：原型切图图标 + 文字胶囊，六项沿弧形横幅铺开 -->
    <div v-else class="bottom-nav-inner">
      <button
        v-for="segment in segments"
        :key="segment.k"
        type="button"
        class="bottom-nav-item"
        :class="{ active: active === segment.k }"
        :title="segment.n"
        :aria-pressed="active === segment.k"
        @click="goTopic(segment.k)"
      >
        <div class="seg-pill">
          <img
            class="seg-icon"
            alt=""
            :src=" active === segment.k ? NAV_ICONS_SEL[segment.k] : NAV_ICONS[segment.k] "
          />
          <span class="seg-label"><span class="seg-label-rest">{{ segment.n.slice(0, segment.n.indexOf(segment.c)) }}</span><i class="seg-label-mark">{{ segment.c }}</i><span class="seg-label-rest">{{ segment.n.slice(segment.n.indexOf(segment.c) + 1) }}</span></span>
        </div>
      </button>
    </div>
  </nav>
</template>

<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { useThemeStore } from '@/stores/theme'
import type { ChainKey } from '@/stores/chain'
import { SEGMENTS } from '@/modules/chain-nav/config'
import dockBg from '@/assets/theme/navigation-bar-bg-light.png'
import bottomBannerLight from '@/assets/theme/bottom-banner.png'
import bottomBannerDark from '@/assets/theme/bottom-banner-dark.png'
import navSeed from '@/assets/theme/nav-seed.png'
import navFarm from '@/assets/theme/nav-farm.png'
import navProcess from '@/assets/theme/nav-process.png'
import navSale from '@/assets/theme/nav-sale.png'
import navSafe from '@/assets/theme/nav-safe.png'
import navService from '@/assets/theme/nav-service.png'

import navProcessSel from '@/assets/theme/nav-process_sel.png'
import navFarmSel from '@/assets/theme/nav-farm_sel.png'
import navSaleSel from '@/assets/theme/nav-sale_sel.png'
import navSafeSel from '@/assets/theme/nav-safe_sel.png'
import navServiceSel from '@/assets/theme/nav-service_sel.png'
import navSeedSel from '@/assets/theme/nav-seed_sel.png'

/** 六个环节的原型切图，顺序与 SEGMENTS 一一对应 */
const NAV_ICONS: Record<ChainKey, string> = {
  seed: navSeed,
  farm: navFarm,
  proc: navProcess,
  sale: navSale,
  safe: navSafe,
  serv: navService,
}

/** 六个环节的原型切图，顺序与 SEGMENTS 一一对应 */
const NAV_ICONS_SEL: Record<ChainKey, string> = {
  seed: navSeedSel,
  farm: navFarmSel,
  proc: navProcessSel,
  sale: navSaleSel,
  safe: navSafeSel,
  serv: navServiceSel,
}

/** 旧版弧形布局开关：默认关闭，需要回退时改为 true */
const LEGACY_ARC_LAYOUT = false

const props = defineProps<{
  active: ChainKey | null
}>()

const router = useRouter()
const theme = useThemeStore()
const bottomBanner = computed(() =>
  theme.mode === 'dark' ? bottomBannerDark : bottomBannerLight,
)
const segments = SEGMENTS

const navRef = ref<HTMLElement | null>(null)
const navStyle = ref<{ left: string; right: string } | null>(null)

let observer: ResizeObserver | null = null
let frame = 0

/** 左侧栏/面板：取最靠右的一块右缘作为导航左边界 */
const LEFT_PANEL_SELECTORS = ['#left-wing', '#chain-panel-left']
/** 右侧面板：取最靠左的一块左缘作为导航右边界 */
const RIGHT_PANEL_SELECTORS = ['#chain-panel', '#right-wing']

function visiblePanels(selectors: string[]): HTMLElement[] {
  return selectors
    .map(selector => document.querySelector<HTMLElement>(selector))
    .filter((el): el is HTMLElement => !!el && el.offsetWidth > 0)
}

/** 取左右面板内缘之间作为横条可用宽度 */
function measure() {
  const nav = navRef.value
  const stage = nav?.offsetParent as HTMLElement | null
  if (!nav || !stage) return

  const leftPanels = visiblePanels(LEFT_PANEL_SELECTORS)
  const rightPanels = visiblePanels(RIGHT_PANEL_SELECTORS)

  // 左边界：所有左侧栏/面板中最靠右的右缘；都没有时退回默认 24 + 442
  const left = leftPanels.length
    ? Math.max(...leftPanels.map(el => el.offsetLeft + el.offsetWidth))
    : 24 + 442

  // 右边界：所有右侧面板中最靠左的左缘；没有右侧面板时与左侧对称
  const stageWidth = stage.clientWidth
  const rightBoundary = rightPanels.length
    ? Math.min(...rightPanels.map(el => el.offsetLeft))
    : null
  const right = rightBoundary === null ? left : stageWidth - rightBoundary

  navStyle.value = { left: `${Math.round(left)}px`, right: `${Math.round(right)}px` }
}

function schedule() {
  if (frame) cancelAnimationFrame(frame)
  frame = requestAnimationFrame(() => {
    frame = 0
    measure()
  })
}

function observePanels() {
  if (typeof ResizeObserver === 'undefined') return
  observer?.disconnect()
  const targets = visiblePanels([...LEFT_PANEL_SELECTORS, ...RIGHT_PANEL_SELECTORS])
  observer = new ResizeObserver(schedule)
  targets.forEach(el => observer!.observe(el))
}

onMounted(async () => {
  await nextTick()
  measure()
  observePanels()
  window.addEventListener('resize', schedule)
})

// 切换环节时左右面板会重建（如「服」新增左侧面板），重新测量并监听新面板
watch(
  () => props.active,
  async () => {
    await nextTick()
    schedule()
    observePanels()
  },
)

onBeforeUnmount(() => {
  if (frame) cancelAnimationFrame(frame)
  frame = 0
  observer?.disconnect()
  observer = null
  window.removeEventListener('resize', schedule)
})

function goTopic(key: ChainKey) {
  void router.push({ name: 'topic', params: { key } })
}
</script>

<style scoped>
.cockpit-bottom-nav {
  position: absolute;
  z-index: 16;
  bottom: 20px;
  pointer-events: none;
}

/* ---------- 新版：原型弧形胶囊导航 + 横幅 + 标语 ---------- */
.dock-decor {
  position: absolute;
  inset: 0;
  z-index: 15;
  pointer-events: none;
}

.dock-banner {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  width: 100%;
  height: 122px;
  object-fit: fill;
}

.dock-slogan {
  position: absolute;
  left: 50%;
  bottom: 28px;
  transform: translateX(-50%);
  color: #164387;
  letter-spacing: 2px;
  white-space: nowrap;
  text-shadow: 0 1px 0 #ffffff, 0 3px 10px #2371f766;
  font-family: YouSheBiaoTiHei;
  font-style: Regular;
  font-size: 40px;
}

.nav-bottom {
  /* 默认安全边界，挂载后由脚本按左右面板实测值覆盖 */
  left: 466px;
  right: 458px;
  bottom: 107px;
  height: 84px;
  display: flex;
  align-items: flex-end;
  --nav-text: #164387;
}

.bottom-nav-inner {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: flex-end;
  gap: 20px;
  justify-content: center;
}

.bottom-nav-item {
  display: flex;
  justify-content: center;
  padding: 0;
  border: 0;
  background: none;
  font-size: 18px;
  cursor: pointer;
  pointer-events: auto;
  transition: transform 0.2s;
}

/* 原型六项沿弧线排布：两端低、中间高 */
.bottom-nav-item:nth-child(1),
.bottom-nav-item:nth-child(6) {
  transform: translateY(55px);
}
.bottom-nav-item:nth-child(2),
.bottom-nav-item:nth-child(5) {
  transform: translateY(37px);
}

.seg-pill {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 42px;
  width: 128px;
  gap: 3px;
  border-radius: 50px;
  background: linear-gradient(#fffffff2, #eaf5ffe8);
  box-shadow: 0 2px 8px #0a4f8a26, inset 0 1px 0 #ffffff;
  color: var(--nav-text);
  transition: transform 0.2s, box-shadow 0.2s;
}
.seg-icon {
  flex: none;
  width: 24px;
  height: 24px;
}

.seg-label {
  min-width: 0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.seg-label-mark {
  font-family: YouSheBiaoTiHei, Youshe, 'Microsoft YaHei', sans-serif;
  font-size: 24px;
  font-style: normal;
  font-weight: 400;
  line-height: 1;
  color: #2371F7;
}

.seg-label-rest {
  font-size: 18px;
  line-height: 26px;
  font-weight: 700;
}

.bottom-nav-item.active .seg-pill {
  background: linear-gradient(180deg, #7AB7FF 0%, #2B76E8 100%);
  border-color: #c5ebff;
  color: #ffffff;
  box-shadow: 0 0 0 3px #00a39933, 0 4px 14px #0a6ed166;
}

.bottom-nav-item.active .seg-label-mark {
  color: #e9a71a;
}

.bottom-nav-item:hover .seg-pill {
  transform: translateY(-2px);
}

:global(body.dark .dock-slogan){
  color: #d8ecff;
  text-shadow: 0 2px 8px #020c1eaa;
}

:global(body.dark .nav-bottom){
  --nav-text: #d8ecff;
}

:global(body.dark .seg-pill){
  border-color: #3e6f9f;
  background: linear-gradient(#0b2e57ee, #082646e6);
}

:global(body.dark .bottom-nav-item.active .seg-pill){
  border-color: #9fdcff;
}

/* ---------- 旧版：弧形轮播导航（保留，默认不渲染） ---------- */
.nav-arc-legacy {
  left: 0;
  right: 0;
  width: 100%;
  height: 152px;
  --nav-text: #185b90;
  --nav-pill: linear-gradient(180deg, #eefaffb8, #6ba5ce8c);
}

.nav-arc-legacy .nav-background {
  position: absolute;
  top: 0;
  right: 0;
  bottom: 0;
  left: 0;
  background-position: center bottom;
  background-size: 100% 100%;
  background-repeat: no-repeat;
}

.nav-arc-legacy .nav-carousel {
  position: absolute;
  bottom: 24px;
  left: 50%;
  transform: translateX(-50%);
  width: 940px;
  height: 164px;
}

.nav-arc-legacy .nav-items {
  position: absolute;
  inset: 0 42px;
}

.nav-arc-legacy .nav-item {
  position: absolute;
  left: calc(var(--slot) * 16.6667%);
  bottom: 6px;
  width: 15.6%;
  min-height: 38px;
  padding: 5px 4px;
  border: 2px solid #dcf5ff;
  border-radius: 28px;
  background: var(--nav-pill);
  color: var(--nav-text);
  font: inherit;
  font-size: 16px;
  line-height: 1.2;
  font-weight: 600;
  cursor: pointer;
  pointer-events: auto;
  transition: background 0.2s, box-shadow 0.2s;
  white-space: nowrap;
}

.nav-arc-legacy .nav-item:nth-child(2),
.nav-arc-legacy .nav-item:nth-child(5) {
  bottom: 78px;
}

.nav-arc-legacy .nav-item:nth-child(3),
.nav-arc-legacy .nav-item:nth-child(4) {
  bottom: 110px;
}

.nav-arc-legacy .nav-item.active {
  background: linear-gradient(135deg, #1685cf, #44b3ef);
  color: #fff;
  border-color: #b3efff;
  box-shadow: 0 0 12px #25c8ff80;
}

.nav-arc-legacy .nav-item:hover {
  filter: brightness(1.12);
}
</style>
