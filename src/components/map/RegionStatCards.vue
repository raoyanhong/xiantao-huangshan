<template>
  <div class="rsc-layer" aria-hidden="true">
    <div
      v-for="card in cards"
      :key="`${card.level}:${card.key}`"
      class="rsc-card"
      :class="`rsc-card--${card.level}`"
      :style="cardStyle(card)"
    >
      <div class="rsc-heading">
        <div class="rsc-name" :title="card.name">{{ card.name }}</div>
        <div class="rsc-farmers"><span>养殖户</span><b>{{ num(card.farmerCount) }}</b><span>户</span></div>
      </div>
      <div class="rsc-grid">
        <div><span>塘口</span><b>{{ num(card.pondCount) }}</b></div>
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
import { REGION_CARD_WIDTH, REGION_CARD_HEIGHT, REGION_DISTRICT_LIFT, type RegionStatCard } from './regionStatLayout';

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
    width: `${REGION_CARD_WIDTH}px`,
    height: `${REGION_CARD_HEIGHT}px`,
    '--district-lift': `${REGION_DISTRICT_LIFT}px`,
    backgroundImage: `url(${cardBg})`,
  };
}
</script>

<style scoped>
.rsc-layer {
  position: absolute;
  inset: 0;
  /* 低于两翼面板(9/21)与顶栏(12)：即便靠近边缘也不会盖住面板 */
  z-index: 8;
  overflow: hidden;
  pointer-events: none;
}

.rsc-card {
  position: absolute;
  transform: translate(-50%, -100%);
  transform-origin: 50% 100%;
  background-repeat: no-repeat;
  background-size: 100% 100%;
  box-sizing: border-box;
  /* 矩形主体四周统一留 8px；背景底部箭头额外预留 4px，不计入内容边距。 */
  padding: 8px 8px 12px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-start;
  text-align: center;
  font-size: 12px;
  line-height: 15px;
  font-weight: 700;
  filter: drop-shadow(0 2px 6px rgba(9, 45, 92, 0.25));
}

.rsc-card--district {
  /* 上移一点，避开乡镇中心处的聚合气泡 */
  transform: translate(-50%, calc(-100% - var(--district-lift)));
}

.rsc-heading {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 6px;
  width: 100%;
  text-align: left;
  line-height: 15px;
  height: 15px;
  flex-shrink: 0;
}

.rsc-farmers {
  display: flex;
  align-items: baseline;
  gap: 2px;
  flex-shrink: 0;
  white-space: nowrap;
  font-size: inherit;
  line-height: 15px;
  color: #164387;
}

.rsc-farmers b {
  color: #2371f7;
  font-size: inherit;
}

.rsc-name {
  min-width: 0;
  font-size: 14px;
  line-height: 15px;
  font-weight: 700;
  color: #164387;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.rsc-grid {
  display: flex;
  column-gap: 8px;
  width: 100%;
  justify-content: space-between;
  height: 15px;
  flex-shrink: 0;
}

.rsc-grid > div {
  display: flex;
  align-items: baseline;
  gap: 4px;
  white-space: nowrap;
  line-height: 15px;
}

.rsc-grid span {
  font-size: inherit;
  font-weight: 700;
  color: #164387;
}

.rsc-grid b {
  font-size: inherit;
  color: #2371f7;
}

/* 面积单位随数字基线对齐，按镇名色弱化一级 */
.rsc-grid b i {
  margin-left: 2px;
  font-style: normal;
  font-size: inherit;
  color: #164387;
}
</style>
