<template>
  <BrandPanel />

  <aside id="right-wing" class="wing home-wing">
    <PanelShell title="一条链" class="chain-card" body-class="chain-body">
        <!-- ① 产业链产值 -->
        <div class="chain-tile chain-hero">
          <div class="hero-side">
            <img class="hero-db" :src="dbIcon" alt="" />
          </div>
          <div class="hero-copy">
            <span class="tile-label">产业链产值</span>
            <div class="tile-num">
              <b>{{ chain.output.v }}</b>
              <span>{{ chain.output.unit }}</span>
            </div>
          </div>
        
        </div>

        <!-- ② 育苗 / 养殖户 -->
        <div class="chain-duo">
          <div class="chain-tile mini">
            <img class="tile-ico" :src="seedIcon" alt="" />
            <div class="mini-copy">
              <span class="tile-label">育苗规模</span>
              <div class="tile-num sm">
                <b>{{ chain.seed?.v ?? '--' }}</b>
                <span>{{ chain.seed?.unit ?? '亿尾' }}</span>
              </div>
            </div>
          </div>
          <div class="chain-tile mini">
            <img class="tile-ico" :src="farmerIcon" alt="" />
            <div class="mini-copy">
              <span class="tile-label">养殖户</span>
              <div class="tile-num sm">
                <b>{{ chain.farmers?.v ?? '--' }}</b>
                <span>{{ chain.farmers?.unit ?? '户' }}</span>
              </div>
            </div>
          </div>
        </div>

        <!-- ③ 养殖面积 / 塘口数量 -->
        <div class="chain-duo">
          <div class="chain-tile mini">
            <img class="tile-ico" :src="gridIcon" alt="" />
            <div class="mini-copy">
              <span class="tile-label">养殖面积</span>
              <div class="tile-num sm">
                <b>{{ chain.area?.v ?? '--' }}</b>
                <span>{{ chain.area?.unit ?? '万亩' }}</span>
              </div>
            </div>
          </div>
          <div class="chain-tile mini">
            <img class="tile-ico" :src="gridIcon2" alt="" />
            <div class="mini-copy">
              <span class="tile-label">塘口数量</span>
              <div class="tile-num sm">
                <b>{{ chain.ponds?.v ?? '--' }}</b>
                <span>{{ chain.ponds?.unit ?? '个' }}</span>
              </div>
            </div>
          </div>
        </div>

        <!-- ④ 养殖网箱 -->
        <div class="chain-tile chain-wide">
          <img class="tile-ico" :src="cageIcon" alt="" />
          <div class="wide-copy">
            <span class="tile-label">养殖网箱</span>
          </div>
          <div class="tile-num wide">
            <b>{{ chain.cages?.v ?? '--' }}</b>
            <span>{{ chain.cages?.unit ?? '万口' }}</span>
          </div>
        </div>

        <!-- ⑤ 产品覆盖 / 出口 -->
        <div class="chain-tile chain-cover">
          <img class="cover-badge" :src="coverIcon" alt="" />
          <div class="cover-metric">
            <span class="tile-label">产品覆盖</span>
            <div class="tile-num sm">
              <b>{{ chain.coverage?.v ?? '' }}</b>
              <span>{{ chain.coverage?.unit ?? '个省市' }}</span>
            </div>
          </div>
          <div class="cover-metric">
            <span class="tile-label">出口</span>
            <div class="tile-num sm">
              <b>{{ chain.exports?.v ?? '' }}</b>
              <span>{{ chain.exports?.unit ?? '个国家/地区' }}</span>
            </div>
          </div>
        </div>
    </PanelShell>

    <PanelShell title="一条心" class="heart-card" body-class="heart-body">
        <div class="heart-rail" role="tablist" aria-label="同心共建分类">
          <button
            v-for="tab in heartTabs"
            :key="tab.key"
            type="button"
            class="heart-tab"
            :class="{ active: tab.key === activeTab }"
            :aria-selected="tab.key === activeTab"
            @click="selectTab(tab.key)"
          >
            <img :src="tab.icon" alt="" />
            <span>{{ tab.label }}</span>
          </button>
        </div>
        <div ref="detailRef" class="heart-detail">
          <section
            v-for="item in heartDetails"
            :key="item.key"
            :ref="el => setSectionRef(el, item.key)"
            class="heart-section"
          >
            <BlockTitle :title="item.title" class="heart-title" />
            <p v-for="(line, li) in item.lines" :key="li" class="heart-line">
              <template v-for="(seg, si) in splitLine(line)" :key="si">
                <b v-if="seg.hl">{{ seg.t }}</b><span v-else>{{ seg.t }}</span>
              </template>
            </p>
          </section>
        </div>
    </PanelShell>
  </aside>
</template>

<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { get } from '@/api/request'
import BrandPanel from './BrandPanel.vue'
import PanelShell from '@/components/panel/PanelShell.vue'
import BlockTitle from '@/components/panel/BlockTitle.vue'
import dbIcon from '../../../image/产业链产值.png'
import seedIcon from '../../../image/育苗规模.png'
import farmerIcon from '../../../image/养殖户.png'
import gridIcon from '../../../image/养殖面积.png'
import gridIcon2 from '../../../image/塘口数量.png'
import cageIcon from '../../../image/养殖网箱.png'
import coverIcon from '../../../image/产品覆盖.png'
import policyIcon from '../../../image/政策领动.png'
import nodeIcon from '../../../image/区域联动.png'
import assocIcon from '../../../image/协会联动.png'

interface OverviewChainRow {
  k: string
  v: string
  unit: string
  pct?: number
}

interface OverviewHeartRow {
  tag: string
  text: string
}

interface HomeOverviewData {
  chain: OverviewChainRow[]
  heart: OverviewHeartRow[]
}

const overview = ref<HomeOverviewData | null>(null)

/** 产业链产值：优先取 chain[] 的 k='产业链产值'，后端未补齐前用指定值 136 亿元兜底 */
const OUTPUT_FALLBACK: OverviewChainRow = { k: '产业链产值', v: '136', unit: '亿元', pct: 100 }

/** 一条链：按现有接口的 k 字段取数，未到数据时返回 null 由模板显示占位 */
const chain = computed(() => {
  const rows = overview.value?.chain ?? []
  const pick = (k: string) => rows.find(row => row.k === k) ?? null
  return {
    output: pick('产业链产值') ?? OUTPUT_FALLBACK,
    seed: pick('育苗'),
    farmers: pick('养殖户'),
    area: pick('养殖面积'),
    ponds: pick('塘口'),
    cages: pick('网箱'),
    coverage: pick('产品覆盖'),
    exports: pick('出口'),
  }
})

interface HeartTab {
  key: string
  label: string
  icon: string
}

interface HeartDetail {
  key: string
  title: string
  lines: string[]
}

interface HeartSegment {
  t: string
  hl: boolean
}

/** 一条心：json 未到时的兜底，字段与 public/mock/home-overview.json 的 heart 一致 */
const HEART_FALLBACK: OverviewHeartRow[] = [
  { tag: '政策领动', text: '省委农办出台「鳝七条」意见\n市政府出台「鳝 22 条」措施' },
  { tag: '区域联动', text: '全国 5 省市协同发展\n全省 8 县市共建共享' },
  { tag: '协会带动', text: '核心会员 51 个，带动农户 8663 户\n推广新技术 7 项' },
]

const tabIcons: Record<string, string> = {
  政策领动: policyIcon,
  区域联动: nodeIcon,
  协会带动: assocIcon,
}

/** 一条心：左右两侧均由 json heart[] 驱动，一行文本按 \n 拆为多条 */
const heartDetails = computed<HeartDetail[]>(() =>
  (overview.value?.heart ?? HEART_FALLBACK).map(row => ({
    key: row.tag,
    title: row.tag,
    lines: row.text.split('\n').map(line => line.trim()).filter(Boolean),
  })),
)

const heartTabs = computed<HeartTab[]>(() =>
  heartDetails.value.map(item => ({
    key: item.key,
    label: item.title,
    icon: tabIcons[item.key] ?? policyIcon,
  })),
)

const activeTab = ref('')
const detailRef = ref<HTMLElement | null>(null)
const sectionRefs: Record<string, HTMLElement> = {}

function setSectionRef(el: unknown, key: string) {
  if (el instanceof HTMLElement) sectionRefs[key] = el
  else delete sectionRefs[key]
}

/** 点击左侧分类：右侧平滑滚动到对应分区 */
function selectTab(key: string) {
  activeTab.value = key
  void nextTick(() => {
    const container = detailRef.value
    const section = sectionRefs[key]
    if (!container || !section) return
    // 页面有自适应 transform 缩放，getBoundingClientRect 是缩放后像素；
    // offsetTop 是 CSS 像素且相对 .heart-detail（position: relative），用它定位才准确。
    container.scrollTo({ top: section.offsetTop - 4, behavior: 'smooth' })
  })
}

watch(
  heartTabs,
  tabs => {
    if (tabs.length && !tabs.some(tab => tab.key === activeTab.value)) {
      activeTab.value = tabs[0].key
    }
  },
  { immediate: true },
)

/** 数字与「短语」高亮，保持设计稿的字重层级（兼容旧数据的〔〕写法） */
function splitLine(line: string): HeartSegment[] {
  return line
    .split(/([「〔][^」〕]*[」〕]|\d+)/)
    .filter(Boolean)
    .map(t => ({ t, hl: /^[「〔]/.test(t) || /^\d+$/.test(t) }))
}

get<HomeOverviewData>('/home-overview')
  .then(data => {
    overview.value = data
  })
  .catch(() => {
    overview.value = null
  })
</script>

<style scoped lang="scss">
/* 合并后单卡占满左翼 */
.brand-card {
  flex: 1;
}

.chain-card {
  display: flex;
  flex-direction: column;
  min-height: 0;
}

.heart-card {
  flex: 2;
}

/* ---------- 首页面板外壳：与六个专题页的 .card / .cp-head / .cp-body 保持一致 ---------- */
.card.brand-card,
.card.chain-card,
.card.heart-card {
  --bc-ink: #164387;
  --bc-sub: #4b83b4;
  --bc-accent: #0a6ed1;
  --bc-num: #2371F7;
  --bc-note: #33587a;
  --bc-sep: rgba(10, 79, 138, 0.1);
}

:global(body.dark .card.brand-card),
:global(body.dark .card.chain-card),
:global(body.dark .card.heart-card) {
  --bc-ink: #c8edff;
  --bc-sub: #8fbee4;
  --bc-accent: #4fc3f7;
  --bc-num: #4fc3f7;
  --bc-note: #cfe6fa;
  --bc-sep: rgba(143, 190, 228, 0.16);
}

/* 内边距与专题页 #chain-panel .cp-body 保持一致 */
.wing#left-wing .brand-body {
  display: flex;
  flex-direction: column;
  gap: 0;
  padding: 14px 14px 16px;
}

/* ① 品牌价值：首行奖章 + 标签/数字并排，次行波浪 + 中国黄鳝之都通栏居中 */
.brand-hero {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 2px 0 12px;
  border: 1px solid #8FC7E888;
  background: linear-gradient(#FFFFFFe0, #EAF6FFb3);
}

.hero-top {
  display: flex;
  align-items: center;
  justify-content: space-around;
  &::before {
    content: '';
    display: block;
    width: 6px;
    height: 80%;
    background: linear-gradient(to bottom, #0f91fe, #70daff);
    border-radius: 5px;
  }
}

.hero-medal {
  width: 96px;
  height: 96px;
  flex: none;
  object-fit: contain;
  filter: drop-shadow(0 2px 6px rgba(10, 79, 138, 0.16));
}

.hero-info {
  display: flex;
  align-items: baseline;
  justify-content: center;
  flex-direction: column;
  gap: 10px;
  min-width: 0;
}

.hero-lab {
  font-size: 18px;
  font-weight: 800;
  letter-spacing: 0.5px;
  color: var(--bc-ink);
  white-space: nowrap;
}

.hero-num {
  display: flex;
  align-items: baseline;
  gap: 5px;
}

.hero-num b {
  font-size: 47px;
  line-height: 1.05;
  font-weight: 800;
  letter-spacing: -1px;
  color: var(--bc-num);
  font-variant-numeric: tabular-nums;
}

.hero-num span {
  font-size: 15px;
  color: var(--bc-sub);
}

.hero-city {
  display: flex;
  align-items: center;
  justify-content: center;  
  gap: 10px;
  width: 100%;
  padding: 10px 0 ;
  border-top: 1px solid var(--bc-sep);
}

.hero-wave {
  width: 82px;
  height: 32px;
  flex: none;
  object-fit: contain;
}

.hero-city span:not(.ph-line) {
  font-size: 26px;
  line-height: 30px;
  font-weight: 800;
  letter-spacing: 2px;
  color: var(--bc-num);
  white-space: nowrap;
}

/* ②③ 荣誉块：左右桂冠对称，中间居中文字 */
.brand-honor {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  padding: 10px 0;
  // border-bottom: 1px solid var(--bc-sep);
  &:not(:last-child) {
    margin-top: 10px !important;
  }
}

.brand-honor .laurel {
  width: 30px;
  height: 54px;
  flex: none;
  object-fit: contain;
  opacity: 0.92;
}

.honor-copy {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  min-width: 0;
  text-align: center;
}

.honor-title {
  font-size: 24px;
  line-height: 30px;
  font-weight: 800;
  letter-spacing: 1px;
  color: var(--bc-ink);
}

.honor-title.small {
  font-size: 22px;
  line-height: 28px;
}

.honor-line {
  font-size: 14px;
  line-height: 20px;
  color: var(--bc-note);
}

.honor-gold .honor-line {
  font-size: 13px;
  line-height: 19px;
  color: var(--bc-sub);

}

.award {
  width: 56px;
  height: 56px;
  flex: none;
  object-fit: contain;
}

/* ---------- 品牌推广：三块之后，保留原句子排版 ---------- */
.promo-rows {
  display: flex;
  flex-direction: column;
  flex: none;
  padding-top: 4px;
}

.promo {
  display: flex;
  align-items: baseline;
  justify-content: center;
  gap: 6px;
  min-height: 40px;
  padding: 4px 0;
}

.promo + .promo {
  border-top: 1px solid var(--bc-sep);
}

.promo .p-txt {
  font-size: 15.5px;
  line-height: 22px;
  color: var(--bc-ink);
  white-space: nowrap;
}

.promo .p-num {
  font-size: 25px;
  line-height: 1;
  font-weight: 800;
  color: var(--bc-num);
  letter-spacing: 0.5px;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

/* 合作知名品牌：标题行 + 2×2 品牌图，位于价格指数之后 */
.logo-block {
  display: flex;
  flex-direction: column;
  gap: 8px;
  flex: 0 1 auto;
  min-height: 0;
  margin-top: 10px;
  padding-top: 10px;
  border-top: 1px solid var(--bc-sep);
}

.logo-head {
  display: flex;
  align-items: center;
  gap: 7px;
  height: 28px;
  flex: none;
}

.logo-head-ico {
  width: 20px;
  height: 20px;
  flex: none;
  object-fit: contain;
}

.logo-head-label {
  font-size: 17px;
  font-weight: 800;
  letter-spacing: 0.5px;
  color: var(--bc-ink);
  white-space: nowrap;
}

.logo-head-num {
  display: flex;
  align-items: baseline;
  gap: 2px;
  margin-left: auto;
}

.logo-head-num b {
  font-size: 16px;
  font-weight: 800;
  color: var(--bc-ink);
  font-variant-numeric: tabular-nums;
}

.logo-head-num b i {
  font-style: normal;
  font-size: 16px;
}

.logo-head-num em {
  font-style: normal;
  font-size: 13px;
  color: var(--bc-sub);
}

/* 2×2 品牌图片：只展示图片本身，不加白底或边框 */
.logo-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  grid-auto-rows: minmax(0, 1fr);
  gap: 8px 12px;
  flex: 0 1 176px;
  min-height: 96px;
}

.logo-tile {
  height: 100%;
  min-height: 0;
  display: flex;
  align-items: center;
  justify-content: center;
}

.logo-tile img {
  max-width: 100%;
  max-height: 100%;
  object-fit: contain;
}

/* 数据未到或图片加载失败时的中性占位，不显示任何品牌文字 */
.logo-fallback {
  width: 70%;
  height: 34px;
  border-radius: 6px;
  background: rgba(10, 79, 138, 0.06);
}

.ph-line {
  display: block;
  flex: 1;
  height: 13px;
  border-radius: 7px;
  background: #8fc7e81f;
}

.ph-val {
  flex: none;
  width: 128px;
  height: 30px;
}

.ph-city {
  flex: none;
  width: 168px;
  height: 22px;
}

.ph-mark {
  width: 112px;
  height: 24px;
  margin: 0 auto;
}

.ph-honor {
  width: 74%;
  margin: 0 auto;
}

/* ---------- 暗色适配 ---------- */
:global(body.dark .hero-medal) {
  filter: drop-shadow(0 2px 8px rgba(0, 0, 0, 0.4));
}

:global(body.dark .hero-wave) {
  filter: brightness(1.35) saturate(1.15);
}

/* 品牌价值卡：浅色白底渐变在深底上过亮，改用系统深色卡片渐变 */
:global(body.dark .brand-hero) {
  border-color: #1b5a93;
  background: linear-gradient(#0b2e57, #082646);
}

:global(body.dark .laurel),
:global(body.dark .award) {
  filter: drop-shadow(0 2px 6px rgba(0, 0, 0, 0.35)) saturate(1.05);
}

:global(body.dark .logo-fallback) {
  background: rgba(143, 190, 228, 0.14);
}

:global(body.dark .logo-head-ico) {
  filter: brightness(1.18);
}

:global(body.dark .ph-line) {
  background: rgba(79, 195, 247, 0.14);
}

/* ---------- 一条链：通栏大卡 + 四张指标卡 ---------- */
.wing#right-wing .chain-body {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.chain-tile {
  flex: 0 0 auto;
  border-radius: 4px;
  background: linear-gradient(91.86deg, rgba(254, 254, 255, 0.88) -10.11%, rgba(220, 238, 255, 0.78) 107.13%);
}

.tile-label {
  font-size: 18px;
  line-height: 1.3;
  font-weight: 700;
  letter-spacing: 0.5px;
  color: var(--bc-ink);
}

.tile-num {
  display: flex;
  align-items: baseline;
  gap: 5px;
}

.tile-num b {
  font-size: 22px; 
  line-height: 1.05;
  font-weight: 800;
  letter-spacing: -1px;
  color: var(--bc-num);
  font-variant-numeric: tabular-nums;
}

.tile-num span {
  font-size: 18px;
  line-height: 1.2;
  color: var(--bc-ink);
  font-weight: 700;
}

/* ① 年销售额 */
.chain-hero {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 15px;
  padding: 25px 15px;
}

.hero-copy {
  flex: 1;
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 2px;
  min-width: 0;
}

.hero-side {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1px;
  flex: none;
}

.hero-db {
  width: 40px;
  height: 40px;
  object-fit: contain;
}

/* ②③ 两列等宽指标卡 */
.chain-duo {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
  flex: 1 1 auto;
  margin-top: 10px;
}

.chain-tile.mini {
  display: flex;
  align-items: center;
  gap: 15px;
  padding: 18px 15px;
}

.tile-ico {
  width: 34px;
  height: 34px;
  flex: none;
  object-fit: contain;
}

.mini-copy,
.wide-copy {
  display: flex;
  flex-direction: column;
  gap: 5px;
  min-width: 0;
}

.tile-num.sm b {
  font-size: 22px;
  line-height: 1.12;
  font-weight: 800;
  letter-spacing: -0.5px;
  color: var(--bc-num);
  font-variant-numeric: tabular-nums;
}

.tile-num.sm span,.tile-num.wide span  {
  font-size: 18px;
  color: var(--bc-ink);
  font-weight: 700;
}

.chain-wide,.chain-cover{
  margin-top: 10px;
}

/* ④ 养殖网箱 */
.chain-wide {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 28px 15px;
}

.tile-num.wide {
  margin-left: auto;
}

.tile-num.wide b {
  font-size: 22px;
  line-height: 1.1;
  font-weight: 800;
  letter-spacing: -0.5px;
  color: var(--bc-num);
  font-variant-numeric: tabular-nums;
}

/* ⑤ 产品覆盖 / 出口 */
.chain-cover {
  display: flex;
  align-items: center;
  gap: 15px;
  padding: 18px 15px;
}

.cover-badge {
  width: 40px;
  height: 40px;
  flex: none;
  object-fit: contain;
}

.cover-metric {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.cover-metric .tile-num {
  min-height: 26px;
}

:global(body.dark .chain-tile) {
  background: linear-gradient(180deg, #0d3a6b 0%, #0a2a52 100%);
  border-color: #1b5a93;
}

:global(body.dark .chain-tile img) {
  filter: brightness(1.18);
}

/* ---------- 一条心：左侧分类切换 + 右侧独立滚动详情 ---------- */
/* .heart-body 由 PanelShell 渲染，scoped 需用 :deep 穿透 */
.wing#right-wing :deep(.heart-body) {
  display: flex;
  flex-direction: row;
  gap: 14px;
  height: 100%;
}

.heart-rail {
  width: 110px;
  flex: none;
  display: flex;
  flex-direction: column;
  gap: 15px;
}

.heart-tab {
  position: relative;
  height: 82px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  border: 1px solid #d7ebfa;
  background: linear-gradient(160deg, #f7fbff 0%, #e3f1fd 100%);
  cursor: pointer;
}

.heart-tab.active {
  border-color: #0b6ed8;
  background: linear-gradient(160deg, #4aa3ee 0%, #0b6ed8 100%);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.45);
}

.heart-tab.active::after {
  content: '';
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  height: 3px;
  background: linear-gradient(90deg, #f7c948, #ffd96a);
}

.heart-tab img {
  width: 30px;
  height: 30px;
  object-fit: contain;
}

.heart-tab.active img {
  filter: brightness(1.8) saturate(0);
}

.heart-tab span {
  font-size: 16px;
  line-height: 19px;
  font-weight: 900;
  letter-spacing: 0.5px;
  color: var(--bc-ink);
  white-space: nowrap;
}

.heart-tab.active span {
  color: #fff;
}

.heart-detail {
  position: relative; /* 作为分区 offsetTop 的定位基准，避开页面缩放影响 */
  flex: 1;
  min-width: 0;
  min-height: 0;
  overflow-y: auto;
  scroll-behavior: smooth;
  /* 点击左侧仍可滚动，但不显示滚动条，保持大屏面板干净 */
  scrollbar-width: none;
  padding-bottom: 4px;
  display: flex;
  flex-direction: column;
  gap: 15px;

  &::-webkit-scrollbar {
    display: none;
  }
}

.heart-section {
  flex: none;
  scroll-margin-top: 4px;
  padding: 10px;
  border: 1px solid rgba(255, 255, 255, 0.78);
  border-radius: 4px;
  background: linear-gradient(180deg, rgba(255,255,255,.72), rgba(232,245,255,.62));
}

.heart-title {
  --panel-block-title-margin: 0 0 10px;
}

.heart-line {
  margin: 0 0 10px;
  padding: 10px 12px;
  border-radius: 4px;
  background: linear-gradient(90deg, #dceeff, #eaf6ff);
  font-size: 16px;
  line-height: 20px;
  color: var(--bc-note);
}

.heart-line:last-child {
  margin-bottom: 0;
}

.heart-line b {
  font-size: 16px;
  font-weight: 900;
  color: var(--bc-num);
  font-variant-numeric: tabular-nums;
}

:global(body.dark .heart-tab) {
  border-color: #1b5a93;
  background: linear-gradient(160deg, #10406f 0%, #0a2a52 100%);
}

:global(body.dark .heart-tab span) {
  color: var(--bc-ink);
}

:global(body.dark .heart-tab.active span) {
  color: #fff;
}

:global(body.dark .heart-section) {
  border-color: #1b5a93;
  background: linear-gradient(180deg, #0d3a6b, #0a2a52);
}

:global(body.dark .heart-line) {
  background: linear-gradient(90deg, #123f70, #164a80);
}

/* 品牌卡末尾的价格指数小节：与上方内容留出呼吸空间 */
.brand-price {
  margin-top: 12px;
  padding-top: 10px;
  border-top: 1px solid var(--bc-sep);
}
</style>
