<template>
  <div class="cp-guide">
    <div class="cp-guide-main">
      <img :src="SALE_PURCHASE_ICON" alt="" />
      <span>{{ guide.purchase.label }}</span>
      <b>{{ guide.purchase.value }}<small>{{ guide.purchase.unit }}</small></b>
    </div>
    <div class="cp-guide-grid">
      <div
        v-for="quote in guide.quotes"
        :key="quote.label"
        class="cp-guide-item"
        :class="[`tone-${quote.tone}`, `val-${quote.valueTone}`]"
      >
        <div class="cp-guide-left">
          <span class="cp-guide-label">{{ quote.label }}</span>
          <div class="cp-guide-value">{{ quote.value }}<small>{{ quote.unit }}</small></div>
        </div>
        <div class="cp-guide-right">
          <span class="cp-guide-mom">
            {{ quote.changeLabel }}
            <i class="cp-guide-arrow">{{ changeMarks[quote.tone] }}</i>
          </span>
          <em class="cp-guide-pct">{{ quote.change }}</em>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { SALE_PURCHASE_ICON } from '../assets'
import type { SalePriceGuide } from '../priceData'

defineProps<{ guide: SalePriceGuide }>()

const changeMarks = { red: '↑', green: '↓', neutral: '—' }
</script>

<style scoped>
.cp-guide {
  display: flex;
  flex-direction: column;
  gap: 10px;
  flex: 1.55 1 0;
  min-height: 0;
}
.cp-guide-main {
  position: relative;
  display: flex;
  align-items: center;
  gap: 10px;
  flex: 0.92 1 0;
  min-height: 62px;
  padding: 0 14px;
  border: 1px solid rgba(255, 255, 255, 0.95);
  border-radius: 4px;
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.95) 0%, rgba(220, 238, 255, 0.85) 100%);
  box-shadow: 0 3px 8px rgba(22, 67, 135, 0.06);
  overflow: hidden;
}
.cp-guide-main::after,
.cp-guide-item::after {
  content: '';
  position: absolute;
  left: 8%;
  right: 8%;
  bottom: 0;
  height: 2px;
  background: linear-gradient(90deg, rgba(82, 186, 255, 0) 0%, rgba(82, 186, 255, 0.65) 28%, #c5fcff 50%, rgba(82, 186, 255, 0.65) 72%, rgba(82, 186, 255, 0) 100%);
  pointer-events: none;
}
.cp-guide-main img {
  width: 40px;
  height: 40px;
  flex: none;
}
.cp-guide-main span {
  flex: 1 1 auto;
  min-width: 0;
  font-size: 18px;
  font-weight: 700;
  line-height: 24px;
  color: #164387;
  white-space: nowrap;
}
.cp-guide-main b {
  flex: none;
  font-family: Bebas, "Microsoft YaHei", sans-serif;
  font-size: 27px;
  line-height: 28px;
  font-weight: 400;
  color: #2371f7;
}
.cp-guide-main b small {
  margin-left: 4px;
  font: 700 18px/24px "Microsoft YaHei", sans-serif;
  color: #164387;
}
.cp-guide-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  grid-auto-rows: 1fr;
  gap: 8px;
  flex: 2 1 0;
  min-height: 0;
}
.cp-guide-item {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 4px;
  min-width: 0;
  height: 100%;
  min-height: 76px;
  padding: 8px 10px;
  border: 1px solid rgba(255, 255, 255, 0.95);
  border-radius: 4px;
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.95) 0%, rgba(220, 238, 255, 0.85) 100%);
  box-shadow: 0 3px 8px rgba(22, 67, 135, 0.06);
  overflow: hidden;
}
.cp-guide-left {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}
.cp-guide-label {
  font-size: 18px;
  font-weight: 700;
  line-height: 24px;
  color: #164387;
  white-space: nowrap;
}
.cp-guide-value {
  font-family: Bebas, "Microsoft YaHei", sans-serif;
  font-size: 26px;
  line-height: 28px;
  color: #2371f7;
  white-space: nowrap;
}
.cp-guide-value small {
  margin-left: 3px;
  font: 700 16px/22px "Microsoft YaHei", sans-serif;
  color: #164387;
}
.cp-guide-item.val-orange .cp-guide-value {
  color: #ff7b00;
}
.cp-guide-item.val-purple .cp-guide-value {
  color: #a535fa;
}
.cp-guide-right {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 4px;
  flex: none;
  min-width: 58px;
}
.cp-guide-mom {
  font-size: 15px;
  line-height: 20px;
  color: #164387;
  white-space: nowrap;
}
.cp-guide-arrow {
  font-style: normal;
  font-weight: 700;
  margin-left: 2px;
  color: #11ca14;
}
.cp-guide-pct {
  font-style: normal;
  font-family: Bebas, "Microsoft YaHei", sans-serif;
  font-size: 19px;
  font-weight: 400;
  line-height: 22px;
  color: #11ca14;
  white-space: nowrap;
}
.cp-guide-item.tone-red .cp-guide-arrow,
.cp-guide-item.tone-red .cp-guide-pct {
  color: #ff4f52;
}
.cp-guide-item.tone-neutral .cp-guide-arrow,
.cp-guide-item.tone-neutral .cp-guide-pct {
  color: #4a6890;
}
body.dark .cp-guide-main,
body.dark .cp-guide-item {
  background: linear-gradient(180deg, #0e3562, #0a2a52);
  border-color: #1b5a93;
}
body.dark .cp-guide-main span,
body.dark .cp-guide-main b small,
body.dark .cp-guide-label,
body.dark .cp-guide-value small {
  color: #d8ecff;
}
body.dark .cp-guide-mom {
  color: #8fbee4;
}
</style>
