<template>
  <div class="farm-metric-strip" :style="{ '--farm-metric-cols': metrics.length }">
    <div v-for="item in metrics" :key="item.label" class="farm-metric" :class="`tone-${item.tone}`">
      <span class="farm-metric-label">{{ item.label }}</span>
      <span class="farm-metric-value">
        <b>{{ item.value }}</b><i v-if="item.unit">{{ item.unit }}</i>
      </span>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { FarmMetricItem } from '../designTokens'

defineProps<{ metrics: FarmMetricItem[] }>()
</script>

<style scoped>
.farm-metric-strip {
  flex: none;
  display: grid;
  grid-template-columns: repeat(var(--farm-metric-cols), minmax(0, 1fr));
  gap: 5px;
}
.farm-metric {
  box-sizing: border-box;
  min-width: 0;
  padding: 7px 1px 9px;
  text-align: center;
  border-radius: 4px;
  background: linear-gradient(181.74deg, rgba(168, 218, 255, 0.7) 1.14%, rgba(226, 242, 255, 0.5) 89.96%);
}
.farm-metric-label {
  display: block;
  font-size: 16px;
  line-height: 24px;
  color: #3f6f9e;
  white-space: nowrap;
}
.farm-metric-value {
  display: block;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.farm-metric-value b {
  font-family: Bebas, 'Microsoft YaHei', sans-serif;
  font-size: 22px;
  line-height: 28px;
  font-weight: 400;
}
.farm-metric-value i {
  margin-left: 2px;
  font-style: normal;
  font-size: 16px;
  line-height: 22px;
  letter-spacing: -0.4px;
  color: #164387;
}
.tone-blue b { color: #2371f7; }
.tone-green b { color: #11CA14; }
.tone-red b { color: #ff4f52; }
.tone-orange b { color: #ff7b00; }
.tone-purple b { color: #A535FA; }
body.dark .farm-metric {
  background: #0a2a52aa;
  box-shadow: inset 0 -2px 0 #1b5a93;
}
body.dark .farm-metric-label,
body.dark .farm-metric-value i {
  color: #d8ecff;
}
</style>
