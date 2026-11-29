<template>
  <div class="cp-insurance">
    <div v-for="item in items" :key="item.label" class="cp-insurance-item">
      <span class="cp-ins-title">{{ item.label }}</span>
      <div class="cp-ins-row">
        <b class="cp-ins-amount">{{ item.amount }}<small>{{ item.amountUnit }}</small></b>
        <em class="cp-ins-cage">
          {{ item.cagePrefix }}<strong :class="`tone-${item.cageTone}`">{{ item.cageValue }}</strong>{{ item.cageUnit }}
        </em>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { FigmaInsuranceItem } from '../figmaData'

defineProps<{ items: FigmaInsuranceItem[] }>()
</script>

<style scoped>
.cp-insurance {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
  flex: 0 0 92px;
  height: 92px;
}
.cp-insurance-item {
  position: relative;
  display: flex;
  flex-direction: column;
  justify-content: center;
  min-width: 0;
  height: 100%;
  padding: 0 11px;
  border: 1px solid rgba(255, 255, 255, 0.95);
  border-radius: 4px;
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.95) 0%, rgba(220, 238, 255, 0.85) 100%);
  box-shadow: 0 3px 8px rgba(22, 67, 135, 0.06);
  overflow: hidden;
}
.cp-insurance-item::after {
  content: '';
  position: absolute;
  left: 8%;
  right: 8%;
  bottom: 0;
  height: 2px;
  background: linear-gradient(90deg, rgba(82, 186, 255, 0) 0%, rgba(82, 186, 255, 0.65) 28%, #c5fcff 50%, rgba(82, 186, 255, 0.65) 72%, rgba(82, 186, 255, 0) 100%);
  pointer-events: none;
}
.cp-ins-title {
  display: block;
  font-size: 18px;
  font-weight: 700;
  line-height: 24px;
  color: #164387;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.cp-ins-row {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 4px;
  margin-top: 8px;
  min-width: 0;
}
.cp-ins-amount {
  flex: none;
  font-family: Bebas, "Microsoft YaHei", sans-serif;
  font-size: 23px;
  line-height: 26px;
  font-weight: 400;
  color: #2371f7;
  white-space: nowrap;
}
.cp-ins-amount small {
  margin-left: 1px;
  font: 400 15px/20px "Microsoft YaHei", sans-serif;
  color: #164387;
}
.cp-ins-cage {
  flex: none;
  font-style: normal;
  font-size: 12px;
  line-height: 16px;
  color: #164387;
  white-space: nowrap;
}
.cp-ins-cage strong {
  font-family: Bebas, "Microsoft YaHei", sans-serif;
  font-size: 16.5px;
  font-weight: 400;
  margin: 0 2px;
}
.cp-ins-cage strong.tone-red {
  color: #ff4f52;
}
.cp-ins-cage strong.tone-green {
  color: #11ca14;
}
body.dark .cp-insurance-item {
  background: linear-gradient(180deg, #0e3562, #0a2a52);
  border-color: #1b5a93;
}
body.dark .cp-ins-title,
body.dark .cp-ins-amount small {
  color: #d8ecff;
}
body.dark .cp-ins-cage {
  color: #8fbee4;
}
</style>
