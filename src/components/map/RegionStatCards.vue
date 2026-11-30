<template>
  <div class="rsc-layer" aria-hidden="true">
    <div
      v-for="card in cards"
      :key="`${card.level}:${card.key}`"
      class="rsc-card"
      :class="`rsc-card--${card.level}`"
      :style="cardStyle(card)"
    >
      <div class="rsc-name" :title="card.name">{{ card.name }}</div>
      <div class="rsc-grid">
        <div><span>塘口</span><b>{{ num(card.pondCount) }}</b></div>
        <div><span>养殖户</span><b>{{ num(card.farmerCount) }}</b></div>
        <div><span>网箱</span><b>{{ num(card.cageCount) }}</b></div>
        <div>
          <span>面积</span>
          <b>{{ areaNum(card.area) }}<i v-if="areaUnit(card.area)">{{ areaUnit(card.area) }}</i></b>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import cardBg from '@/assets/image/region/rectangle-card-light.png';
import type { RegionStatCard } from './useRegionStatCards';

defineProps<{ cards: RegionStatCard[] }>();

function num(value: number | null) {
  return value === null ? '—' : value.toLocaleString('zh-CN');
}

/** 面积数值：≥ 1 万亩折算万亩，否则亩 */
function areaNum(value: number | null) {
  if (value === null) return '—';
  if (value >= 10000) return (value / 10000).toFixed(2);
  return `${value >= 100 ? Math.round(value) : value.toFixed(1)}`;
}

/** 面积单位：空值不显示单位 */
function areaUnit(value: number | null) {
  if (value === null) return '';
  return value >= 10000 ? '万亩' : '亩';
}

function cardStyle(card: RegionStatCard) {
  return {
    left: `${card.x}px`,
    top: `${card.y}px`,
    // width: `${REGION_CARD_WIDTH}px`,
    // height: `${REGION_CARD_HEIGHT}px`,
    backgroundImage: `url(${cardBg})`,
  };
}
</script>

<style scoped>
.rsc-layer {
  position: absolute;
  inset: 0;
  z-index: 24;
  overflow: hidden;
  pointer-events: none;
}

.rsc-card {
  position: absolute;
  /* width: 220px; */
  /* aspect-ratio: 105 / 86;  */
  transform: translate(-50%, -100%);
  transform-origin: 50% 100%;
  background-repeat: no-repeat;
  background-size: 100% 100%;
  box-sizing: border-box;
  padding: 10px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 5px;
  text-align: center;
  filter: drop-shadow(0 4px 14px rgba(9, 45, 92, 0.25));
}

.rsc-card--district {
  /* 上移一点，避开乡镇中心处的聚合气泡 */
  transform: translate(-50%, calc(-100% - 34px));
}

.rsc-name {
  max-width: 100%;
  font-size: 18px;
  font-weight: 700;
  color: #164387;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.rsc-grid {
  display: grid;
  grid-template-columns: auto auto;
  gap: 5px 14px;
  margin-top: 2px;
  width: 100%;
  justify-content: center;
}

.rsc-grid > div {
    display: flex;
    align-items: baseline;
    justify-content: left;
    gap: 10px;
    white-space: nowrap;
}

.rsc-grid span {
  font-size: 16px;
  font-weight: 700;
  color: #164387;
}

.rsc-grid b {
  font-size: 22px;
  color: #2371f7;
}

/* 面积单位随数字基线对齐，按镇名色弱化一级 */
.rsc-grid b i {
  font-style: normal;
  font-size: 16px;
  color: #164387;
}
</style>
