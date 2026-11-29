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
  if (!isToggleable(item)) return
  emit('toggle-layer', item.layerKey, item.label)
}

/** 悬停提示用当前数据值，避免写死原型演示数字 */
function layerTitle(item: FarmKpi) {
  const value = `${item.value}${item.unit || ''}`
  return isToggleable(item)
    ? `叠加：${value} ${item.label}图层（再次点击收起）`
    : `${value} ${item.label}`
}
</script>
