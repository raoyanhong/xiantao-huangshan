<template>
  <section class="price-block" aria-label="价格指数">
    <BlockTitle title="价格指数" />
    <div class="price-view">
      <ul class="price-track" :style="{ animationDuration: scrollDuration }">
        <li
          v-for="(quote, index) in loopQuotes"
          :key="`${quote.label}-${index}`"
          class="price-card"
          :aria-hidden="index >= quotes.length ? 'true' : undefined"
        >
          <div class="price-label">{{ quote.label }}</div>
          <div class="price-card-body">
            <span class="price">{{ quote.value }}</span>
            <span class="unit">{{ quote.unit }}</span>
            <span class="change" :class="quote.tone" :title="quote.changeLabel">
              <span class="change-label">{{ quote.changeLabel }}</span>{{ quote.change }}
            </span>
          </div>
          <img class="trend" :src="trendImages[quote.tone]" alt="" />
        </li>
      </ul>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import BlockTitle from '@/components/panel/BlockTitle.vue'
import { createSalePrices } from '@/modules/sale-chain/priceData'
import { useSaleDay } from '@/modules/sale-chain/useSaleDay'
import trendUp from '../../../image/trend-up.png'
import trendFlat from '../../../image/trend-flat.png'
import trendDown from '../../../image/trend-down.png'

const trendImages = { red: trendUp, green: trendDown, neutral: trendFlat }
const saleDay = useSaleDay()

// 直接使用市场销售页的四档当日报价和环比。
const quotes = computed(() => createSalePrices(saleDay.value).priceGuide.quotes)

// 复制一组卡片，滚完第一组时回到起点，实现无缝轮播。
const loopQuotes = computed(() => [...quotes.value, ...quotes.value])
const scrollDuration = computed(() => `${quotes.value.length * 3}s`)
</script>

<style scoped>
.price-block {
  padding: 0 10px 10px;
  margin-top: 10px;
}

.price-view {
  overflow: hidden;
  mask-image: linear-gradient(90deg, transparent, #000 10px, #000 calc(100% - 10px), transparent);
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

.price-view:hover .price-track {
  animation-play-state: paused;
}

@keyframes priceScroll {
  to { transform: translateX(-50%); }
}

.price-card {
  position: relative;
  box-sizing: border-box;
  flex: 0 0 136px;
  height: 84px;
  margin-right: 8px;
  padding: 6px 8px;
  overflow: hidden;
  border: 1px solid rgba(255, 255, 255, 0.85);
  border-radius: 6px;
  color: var(--bc-ink);
  background: linear-gradient(180deg, #fff 0%, #f2f9ff 100%);
}

.price-label {
  font-size: 14px;
  line-height: 16px;
  font-weight: 700;
}

.price-card-body {
  display: flex;
  align-items: baseline;
  gap: 2px;
  margin-top: 4px;
  white-space: nowrap;
}

.price {
  font-size: 20px;
  line-height: 24px;
  font-variant-numeric: tabular-nums;
}

.unit,
.change {
  font-size: 10px;
}

.change {
  margin-left: auto;
  font-weight: 800;
}

.change-label {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
}

.change.red { color: #ed2b2b; }
.change.green { color: #21a53b; }
.change.neutral { color: var(--bc-note); }

.trend {
  position: absolute;
  left: 0;
  bottom: 0;
  width: 100%;
  height: 30px;
  object-fit: fill;
  pointer-events: none;
}

body.dark .price-block {
  border-color: #1b5a93;
  background: linear-gradient(180deg, #0d3a6b 0%, #0a2a52 100%);
}

body.dark .price-card {
  border-color: #1b5a93;
  background: linear-gradient(180deg, #10406f 0%, #0a2a52 100%);
}
</style>
