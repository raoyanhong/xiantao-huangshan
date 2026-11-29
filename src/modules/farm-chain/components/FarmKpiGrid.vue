<template>
  <div class="cp-kpis cp-kpis-icon">
    <div
      v-for="item in items"
      :key="item.layerKey"
      class="cp-kpi"
      :class="{ 'cp-kpi-act': isToggleable(item) }"
      :data-farm-toggle="item.layerKey"
      :title="layerTitle(item)"
      @click="onClick(item)"
    >
      <img class="cp-kpi-ico" :src="ICONS[item.layerKey]" alt="" />
      <div class="cp-kpi-main">
        <span>{{ item.label }}</span>
        <b>{{ item.value }}<small v-if="item.unit">{{ item.unit }}</small></b>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { FarmKpi, FarmLayerKey } from '../types'
import iconFarmer from '@/assets/image/farm/kpi-member.png'
import iconArea from '@/assets/image/farm/kpi-area.png'
import iconPond from '@/assets/image/farm/kpi-pond.png'
import iconBox from '@/assets/image/farm/kpi-cage.png'

const props = defineProps<{
  items: FarmKpi[]
  /** 当前已叠加的图层（与地图可见性一致） */
  activeKeys: FarmLayerKey[]
  /** 可切换的地图图层；未列出的 KPI 仅展示数值，不提供点击入口 */
  toggleable: FarmLayerKey[]
}>()

const emit = defineEmits<{
  'toggle-layer': [key: FarmLayerKey, label: string]
  /** 点击「养殖会员」统计：打开右侧会员列表面板 */
  'member-list': []
}>()

/** 指标图标：健康养殖原型提供的 40×40 蓝色切图 */
const ICONS: Record<FarmLayerKey, string> = {
  farmer: iconFarmer,
  area: iconArea,
  pond: iconPond,
  box: iconBox,
}

function isToggleable(item: FarmKpi) {
  return props.toggleable.includes(item.layerKey)
}

function onClick(item: FarmKpi) {
  // 「养殖会员」是会员列表入口，不再承担图层开关
  if (item.layerKey === 'farmer') {
    emit('member-list')
    return
  }
  if (!isToggleable(item)) return
  emit('toggle-layer', item.layerKey, item.label)
}

/** 悬停提示用当前数据值，避免写死原型演示数字 */
function layerTitle(item: FarmKpi) {
  const value = `${item.value}${item.unit || ''}`
  if (item.layerKey === 'farmer') return `查看养殖会员列表：${value}`
  return isToggleable(item)
    ? `叠加：${value} ${item.label}图层（再次点击收起）`
    : `${value} ${item.label}`
}
</script>

<style scoped>
/* 会员统计是可点击入口，给一点 hover 反馈（其余 KPI 仍按原样式） */
.cp-kpi[data-farm-toggle='farmer'] {
  cursor: pointer;
  transition: transform 0.15s, box-shadow 0.15s;
}
.cp-kpi[data-farm-toggle='farmer']:hover {
  transform: translateY(-1px);
  box-shadow: 0 6px 14px #2b7cc42e, inset 0 -2px 0 #bfe6ffcc;
}
</style>
