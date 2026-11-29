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
        :class="`tone-${quote.tone}`"
      >
        <span v-if="quote.badge" class="cp-guide-badge">{{ quote.badge }}</span>
        <div class="cp-guide-head">
          <b>{{ quote.label }}</b>
          <em>{{ quote.changeLabel }} {{ quote.change }}</em>
        </div>
        <div class="cp-guide-value">{{ quote.value }}<small>{{ quote.unit }}</small></div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { SALE_PURCHASE_ICON } from '../assets'
import type { PriceGuide } from '../types'

defineProps<{ guide: PriceGuide }>()
</script>

<style scoped>
.cp-guide {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-height: 0;
}
.cp-guide-main {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 6px 10px;
  border: 1px solid #cfe6f7;
  border-radius: 6px;
  background: linear-gradient(180deg, #fff, #eaf6ff);
}
.cp-guide-main img {
  width: 40px;
  height: 40px;
  flex: none;
}
.cp-guide-main span {
  flex: 1 1 auto;
  min-width: 0;
  font-size: 16px;
  line-height: 22px;
  color: var(--ink);
  white-space: nowrap;
}
.cp-guide-main b {
  flex: none;
  font-family: Bebas, "Microsoft YaHei", sans-serif;
  font-size: 22px;
  line-height: 28px;
  color: var(--brand);
}
.cp-guide-main b small {
  margin-left: 2px;
  font: 400 16px/20px "Microsoft YaHei", sans-serif;
  color: var(--sub);
}
.cp-guide-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 6px;
}
.cp-guide-item {
  position: relative;
  min-width: 0;
  padding: 6px 8px;
  border: 1px solid #cfe6f7;
  border-radius: 6px;
  background: linear-gradient(180deg, #fff, #eef8ff);
}
.cp-guide-item:has(.cp-guide-badge) {
  padding-top: 15px;
}
.cp-guide-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 4px;
  min-width: 0;
}
.cp-guide-head b {
  font-size: 16px;
  line-height: 22px;
  color: var(--ink);
  white-space: nowrap;
}
.cp-guide-head em {
  font-style: normal;
  font-size: 16px;
  line-height: 20px;
  color: var(--green);
  white-space: nowrap;
}
.cp-guide-value {
  font-family: Bebas, "Microsoft YaHei", sans-serif;
  font-size: 22px;
  line-height: 28px;
  color: var(--brand);
  white-space: nowrap;
}
.cp-guide-value small {
  margin-left: 2px;
  font: 400 16px/20px "Microsoft YaHei", sans-serif;
  color: var(--sub);
}
.cp-guide-item.tone-red .cp-guide-head em {
  color: var(--red);
}
.cp-guide-item.tone-red .cp-guide-value {
  color: #7b4bc4;
}
.cp-guide-item.tone-green .cp-guide-value {
  color: var(--green);
}
.cp-guide-badge {
  position: absolute;
  top: -12px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 1;
  padding: 0 7px;
  border-radius: 4px;
  background: #2e86d8;
  color: #fff;
  font-size: 16px;
  line-height: 20px;
  white-space: nowrap;
}
body.dark .cp-guide-main,
body.dark .cp-guide-item {
  background: linear-gradient(180deg, #0e3562, #0a2a52);
  border-color: #1b5a93;
}
body.dark .cp-guide-main span,
body.dark .cp-guide-head b {
  color: #d8ecff;
}
</style>
