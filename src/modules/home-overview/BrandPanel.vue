<template>
  <aside id="left-wing" class="wing home-wing" aria-label="一品牌">
    <PanelShell title="一品牌" class="brand-card" body-class="brand-body">
        <!-- 品牌价值 -->
        <section class="brand-hero" aria-label="品牌价值">
          <div class="hero-top">
            <img class="hero-medal" :src="medalBig" alt="品牌价值奖章" />
            <div class="hero-info">
              <span class="hero-lab t-title">品牌价值</span>
              <div class="hero-num">
                <b class="t-num t-num--accent">306.51</b><span class="t-unit">亿元</span>
              </div>
            </div>
          </div>
          <div class="hero-city">
            <img class="hero-wave" :src="waveIcon" alt="" />
            <strong class="t-title">中国黄鳝之都</strong>
          </div>
        </section>

        <!-- 区域公用品牌 -->
        <section class="brand-honor" aria-label="区域公用品牌荣誉">
          <img class="laurel" :src="leafLeft" alt="" />
          <div class="honor-copy">
            <b class="honor-title t-title">TOP100</b>
            <span class="honor-line t-sub">2024 中国地理标志农产品(水产)</span>
            <span class="honor-line t-sub">区域公用品牌</span>
          </div>
          <img class="laurel" :src="leafRight" alt="" />
        </section>

        <!-- 金奖 -->
        <section class="brand-honor honor-gold" aria-label="金奖荣誉">
          <img class="laurel" :src="leafLeft" alt="" />
          <img class="award" :src="awardIcon" alt="金奖奖杯" />
          <div class="honor-copy">
            <b class="honor-title t-title">2025 金奖</b>
            <span class="honor-line t-sub">水产地理标志区域公用品牌博览会</span>
          </div>
          <img class="laurel" :src="leafRight" alt="" />
        </section>

        <!-- 品牌推广 -->
        <ul class="promo-rows" aria-label="品牌推广成果">
          <li v-for="(row, index) in promoRows" :key="index" class="promo">
            <img :src="row.icon" alt="" />
            <span class="p-txt t-title">{{ row.label }}</span>
            <b class="p-num t-num t-num--accent">{{ row.value }}</b>
            <span v-if="row.unit" class="p-unit t-unit">{{ row.unit }}</span>
            <span v-if="row.note" class="p-note t-title">{{ row.note }}</span>
          </li>
        </ul>

        <!-- 价格指数 -->
        <section class="price-block" aria-label="价格指数">
          <h3 class="block-title">价格指数</h3>
          <div class="price-view" @mouseenter="paused = true" @mouseleave="paused = false">
            <ul
              class="price-track"
              :class="{ 'is-paused': paused }"
              :style="{ animationDuration: scrollDuration }"
            >
              <li
                v-for="(item, index) in loopPrices"
                :key="`${index}-${item.specKey}-${item.market}`"
                class="price-card"
                :aria-hidden="index >= prices.length ? 'true' : undefined"
              >
                <div class="price-card-head">
                  <span class="spec" :class="item.specKey">规格·{{ item.spec }}</span>
                  <span class="market" :title="item.marketFull">{{ item.market }}</span>
                </div>
                <div class="price-card-body">
                  <span class="price t-num t-num--ink">{{ item.price }}</span>
                  <span class="change" :class="item.trend">{{ item.change }}</span>
                </div>
                <img class="trend" :src="item.chart" alt="" />
              </li>
            </ul>
          </div>
        </section>

        <!-- 合作知名品牌 -->
        <section class="logo-block" aria-label="合作知名品牌">
          <h3 class="block-title t-title">合作知名品牌</h3>
          <ul class="logo-grid">
            <li v-for="brand in brands" :key="brand.name" class="logo-tile">
              <img :src="brand.logo" :alt="brand.name" />
              <span class="t-name">{{ brand.name }}</span>
            </li>
          </ul>
        </section>
    </PanelShell>
  </aside>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import PanelShell from '@/components/panel/PanelShell.vue'
import { get } from '@/api/request'
import type { BrandData, PriceTickerItem } from '@/modules/brand/types'
import medalBig from '../../../image/medal.png'
import waveIcon from '../../../image/wave.png'
import awardIcon from '../../../image/award.png'
import leafLeft from '../../../image/leaf_transparent_left.png'
import leafRight from '../../../image/leaf_transparent_right.png'
import promoIcon1 from '../../../image/品牌推广.png'
import promoIcon2 from '../../../image/参加全国性展会.png'
import promoIcon3 from '../../../image/联合国新春活动.png'
import promoIcon4 from '../../../image/合作知名品牌.png'
import trendUp from '../../../image/trend-up.png'
import trendFlat from '../../../image/trend-flat.png'
import trendDown from '../../../image/trend-down.png'
import logo1 from '../../../image/良品铺子.png'
import logo2 from '../../../image/永辉超市.png'
import logo3 from '../../../image/山姆会员商店.png'
import logo4 from '../../../image/盒马鲜生.png'

interface PromoRow {
  icon: string
  label: string
  value: string
  unit: string
  note: string
}

interface PriceCardItem {
  spec: string
  specKey: PriceTickerItem['specKey']
  market: string
  marketFull: string
  price: string
  change: string
  trend: 'down' | 'up' | 'flat'
  chart: string
}

interface BrandLogo {
  name: string
  logo: string
}

const promoRows: PromoRow[] = [
  { icon: promoIcon1, label: '品牌推广', value: '20+', unit: '座', note: '城市' },
  { icon: promoIcon2, label: '参加全国性展会', value: '20+', unit: '场', note: '' },
  { icon: promoIcon3, label: '亮相', value: '2026', unit: '年', note: '联合国新春活动' },
  { icon: promoIcon4, label: '合作知名品牌', value: '30+', unit: '个', note: '' },
]

const rows = ref<PriceTickerItem[]>([])
const paused = ref(false)

/** 数据取自 brand.json 的 priceTicker：大/中/小 × 先锋/白沙洲，共 6 条 */
const prices = computed<PriceCardItem[]>(() =>
  rows.value.map(row => {
    const trend: PriceCardItem['trend'] =
      row.changePct > 0.001 ? 'up' : row.changePct < -0.001 ? 'down' : 'flat'
    const change =
      trend === 'flat'
        ? '—'
        : `${trend === 'up' ? '▲' : '▼'}${Math.abs(row.changePct).toFixed(2)}%`
    return {
      spec: row.spec,
      specKey: row.specKey,
      market: row.market,
      marketFull: row.marketFull,
      price: row.price.toFixed(2),
      change,
      trend,
      chart: trend === 'up' ? trendUp : trend === 'down' ? trendDown : trendFlat,
    }
  }),
)

/** 复制一份实现无缝循环；动画走 translateX(-50%) */
const loopPrices = computed(() => [...prices.value, ...prices.value])

/** 每张卡约 3 秒滚过，条数增减时速度保持稳定 */
const scrollDuration = computed(() => `${Math.max(prices.value.length * 3, 12)}s`)

onMounted(() => {
  get<BrandData>('/brand')
    .then(data => {
      if (Array.isArray(data?.priceTicker) && data.priceTicker.length) {
        rows.value = data.priceTicker
      }
    })
    .catch(() => {
      // 本地 JSON 不可用时保持空列表
    })
})

const brands: BrandLogo[] = [
  { name: '良品铺子', logo: logo1 },
  { name: '永辉超市', logo: logo2 },
  { name: '山姆会员商店', logo: logo3 },
  { name: '盒马鲜生', logo: logo4 },
]
</script>

<style scoped lang="scss">
.card.brand-card {
  flex: 1;
  --bc-ink: #164387;
  --bc-sub: #164387;
  --bc-num: #2371F7;
  --bc-note: #33587a;
  --bc-sep: rgba(12, 72, 132, 0.13);
}

:global(body.dark .card.brand-card) {
  --bc-ink: #c8edff;
  --bc-sub: #8fbee4;
  --bc-num: #4fc3f7;
  --bc-note: #cfe6fa;
  --bc-sep: rgba(143, 190, 228, 0.16);
}

.brand-body {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.brand-hero,
.brand-honor,
.promo-rows {
  flex: 0 0 auto;
  border-radius: 8px;
  background: linear-gradient(91.86deg, rgba(254, 254, 255, 0.88) -10.11%, rgba(220, 238, 255, 0.78) 107.13%);
  &:not(.brand-hero) {
    margin-top: 10px;
  }
}

.brand-hero {
  padding: 10px 15px;
}

.hero-top {
  display: grid;
  align-items: center;
  grid-template-columns: 100px auto;
  padding-left: 10px;
}

.hero-medal {
  width: 70px;
  height: 70px;
  flex: none;
  object-fit: contain;
  filter: drop-shadow(0 2px 4px rgba(10, 79, 138, 0.18));
}

.hero-info {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.hero-lab {
  letter-spacing: 1px;
}

.hero-num {
  display: flex;
  align-items: baseline;
  gap: 6px;
}

.hero-num b {
  line-height: 26px;
}

.hero-num span {
  line-height: 20px;
}

.hero-city {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-top: 6px;
  padding-top: 6px;
  border-top: 1px solid var(--bc-sep);
}

.hero-wave {
  width: 102px;
  flex: none;
  object-fit: contain;
}

.hero-city strong {
  line-height: 26px;
}

.brand-honor {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  height: 92px;
  padding: 10px 12px;
}

.brand-honor .laurel {
  width: 46px;
  flex: none;
  object-fit: contain;
}

.honor-copy {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 3px;
  text-align: center;
}

.honor-title {
  line-height: 24px;
}

.honor-line {
  line-height: 22px;
  white-space: nowrap;
}

.honor-gold .award {
  width: 52px;
  height: 52px;
  flex: none;
  object-fit: contain;
}

.promo-rows {
  margin: 0;
  padding: 0;
  list-style: none;
}

.promo {
  display: flex;
  align-items: flex-end;
  gap: 3px;
  min-height: 52px;
  padding:12px 12px 12px 30px;
}

.promo + .promo {
  border-top: 1px solid var(--bc-sep);
}

.promo img {
  width: 32px;
  height: 32px;
  flex: none;
  margin-right: 15px;
  object-fit: contain;
}

.promo .p-txt {
  line-height: 26px;
  white-space: nowrap;
}

.promo .p-num {
  line-height: 26px;
}

.promo .p-unit {
  line-height: 22px;
  white-space: nowrap;
}

.promo .p-note {
  line-height: 26px;
  white-space: nowrap;
}

.price-block {
  padding:0 10px 10px;
  margin-top: 10px;

}

.block-title {
  position: relative;
  margin: 0 0 8px;
  padding-left: 12px;
  font-size: 18px;
  line-height: 24px;
  font-weight: 900;
  letter-spacing: 1px;
  color: var(--bc-ink);
}

.block-title::before {
  content: '';
  position: absolute;
  left: 0;
  top: 3px;
  width: 4px;
  height: 16px;
  border-radius: 2px;
  background: #2371F7;
}

.price-view {
  overflow: hidden;
  -webkit-mask-image: linear-gradient(90deg, transparent 0, #000 10px, #000 calc(100% - 10px), transparent 100%);
  mask-image: linear-gradient(90deg, transparent 0, #000 10px, #000 calc(100% - 10px), transparent 100%);
}

.price-track {
  display: flex;
  width: max-content;
  margin: 0;
  padding: 0;
  list-style: none;
  animation: priceScroll linear infinite;
  will-change: transform;
}
.price-track.is-paused {
  animation-play-state: paused;
}
@keyframes priceScroll {
  from { transform: translateX(0); }
  to { transform: translateX(-50%); }
}

.price-card {
  position: relative;
  box-sizing: border-box;
  flex: 0 0 126px;
  height: 84px;
  margin-right: 8px;
  padding: 6px 8px;
  overflow: hidden;
  border: 1px solid rgba(255, 255, 255, 0.85);
  border-radius: 6px;
  background: linear-gradient(180deg, #fff 0%, #f2f9ff 100%);
}

.price-card-head {
  display: flex;
  align-items: center;
  gap: 4px;
  min-width: 0;
  line-height: 16px;
}

.price-card .spec {
  flex: none;
  padding: 0 3px;
  font-size: 9.5px;
  line-height: 14px;
  font-weight: 700;
  color: #fff;
  white-space: nowrap;
  border-radius: 3px;
}
.price-card .spec.s1 { background: #0A4F8A; }
.price-card .spec.s2 { background: #00A399; }
.price-card .spec.s3 { background: #D98A00; }

.price-card .market {
  min-width: 0;
  overflow: hidden;
  font-size: 13px;
  font-weight: 700;
  color: var(--bc-ink);
  white-space: nowrap;
  text-overflow: ellipsis;
}

.price-card-body {
  display: flex;
  align-items: baseline;
  gap: 2px;
  margin-top: 4px;
}

.price-card .price {
  font-size: 20px;
  line-height: 24px;
}

.price-card .change {
  margin-left: auto;
  font-size: 10px;
  line-height: 14px;
  font-weight: 800;
  white-space: nowrap;
}

.price-card .trend {
  position: absolute;
  left: 0;
  bottom: 0;
  width: 100%;
  height: 30px;
  object-fit: fill;
  pointer-events: none;
}

.change.down { color: #21a53b; }
.change.up { color: #ed2b2b; }
.change.flat { color: #4b6077; }

.logo-block {
  padding:0 10px;
}

.logo-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  grid-template-rows: 44px 44px;
  gap: 10px 12px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.logo-tile {
  display: flex;
  align-items: center;
  gap: 9px;
  padding: 15px;
  border: 1px solid rgba(255, 255, 255, 0.85);
  border-radius: 6px;
  background: linear-gradient(180deg, #fff 0%, #f2f9ff 100%);
}

.logo-tile img {
  width: 28px;
  height: 28px;
  flex: none;
  object-fit: contain;
}

.logo-tile span {
  line-height: 22px;
  white-space: nowrap;
}

/* 左翼通用字级：相同属性只定义一次，颜色走变量以兼容暗色主题 */
.t-title {
  font-weight: 700;
  font-size: 18px;
  color: var(--bc-ink);
}

.t-sub {
  font-weight: 400;
  font-size: 16px;
  color: var(--bc-ink);
}

.t-name {
  font-weight: 700;
  font-size: 16px;
  color: var(--bc-ink);
}

.t-num {
  font-weight: 400;
  font-size: 22px;
  font-variant-numeric: tabular-nums;
}

.t-num--accent {
  color: var(--bc-num);
  font-weight: 800;
}

.t-num--ink {
  color: var(--bc-ink);
}

.t-unit {
  font-weight: 400;
  font-size: 14px;
  color: var(--bc-ink);
}

:global(body.dark .brand-hero),
:global(body.dark .brand-honor),
:global(body.dark .promo-rows),
:global(body.dark .price-block),
:global(body.dark .logo-block) {
  border-color: #1b5a93;
  background: linear-gradient(180deg, #0d3a6b 0%, #0a2a52 100%);
}

:global(body.dark .price-card),
:global(body.dark .logo-tile) {
  border-color: #1b5a93;
  background: linear-gradient(180deg, #10406f 0%, #0a2a52 100%);
}

:global(body.dark .price-card .spec.s1) { background: #2E86D8; }
:global(body.dark .price-card .spec.s2) { background: #00B7AC; }
:global(body.dark .price-card .spec.s3) { background: #E8A23A; color: #3A2600; }

:global(body.dark .hero-medal),
:global(body.dark .award),
:global(body.dark .laurel) {
  filter: drop-shadow(0 2px 6px rgba(0, 0, 0, 0.35)) saturate(1.05);
}
</style>
