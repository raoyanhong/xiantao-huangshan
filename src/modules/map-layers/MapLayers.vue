<template>
  <div id="map-actions">
    <button type="button" title="放大" aria-label="放大" @click="emit('zoom', 1.4)">＋</button>
    <button type="button" title="缩小" aria-label="缩小" @click="emit('zoom', 1 / 1.4)">－</button>
    <button class="map-icon-btn" type="button" title="复位" aria-label="复位" @click="emit('reset')">
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="12" r="6.5" />
        <path d="M12 2v3.5M12 18.5V22M2 12h3.5M18.5 12H22" />
        <circle cx="12" cy="12" r="1.6" />
      </svg>
    </button>
  </div>

  <div id="layer-pop" v-show="open">
    <h3>图层管理</h3>
    <button class="x" type="button" title="关闭" aria-label="关闭" @click="open = false">×</button>
    <div class="grp">底图</div>
    <el-radio-group :model-value="mode" class="bms" @change="onBasemap">
      <el-radio-button
        v-for="item in basemaps"
        :key="item.k"
        :value="item.k"
        :class="{ busy: switching && mode !== item.k }"
        :disabled="!!switching && mode !== item.k"
      >
        <img :src="item.img" alt="" />
        <span>{{ item.n }}</span>
      </el-radio-button>
    </el-radio-group>
    <el-checkbox :model-value="xt" class="lyr" @change="onXt">
      <span class="nm">仙桃 0.5m 影像</span><span class="src">按需加载</span>
    </el-checkbox>
    <template v-for="group in groups" :key="group.name">
      <div class="grp">{{ group.name }}</div>
      <el-checkbox
        v-for="layer in group.items"
        :key="layer.k"
        :model-value="layer.on"
        class="lyr"
        @change="(value: string | number | boolean) => onLayerChange(layer, value)"
      >
        <span :style="{ color: layer.c }">●</span><span class="nm">{{ layer.n }}</span><span class="src">{{ layer.src }}</span>
      </el-checkbox>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { storeToRefs } from 'pinia'
import { MAP_LAYERS, type MapLayerItem } from './config'
import { CATALOG_LAYERS } from './catalog'
import { useChainStore } from '@/stores/chain'
import type { BasemapMode } from '@/components/map/mapLayerGroups'
import vectorImg from '@/assets/theme/vector.png'
import imageryImg from '@/assets/theme/image.png'

const props = defineProps<{
  mode: BasemapMode
  switching?: boolean
  xt?: boolean
  catalog?: Record<string, boolean>
  /** 图层面板显隐：由右上角「资源全景」控制 */
  open?: boolean
}>()

const emit = defineEmits<{
  toggle: [key: string, on: boolean, name: string]
  zoom: [factor: number]
  reset: []
  basemap: [mode: BasemapMode]
  xt: [on: boolean]
  catalog: [id: string, on: boolean]
  'update:open': [value: boolean]
}>()

const catalogLayers = CATALOG_LAYERS

/** 目录服务图层也按业务分组展示，统一渲染；带 catalogId 的走 catalog 事件 */
interface LayerRow extends MapLayerItem {
  catalogId?: string
}

const basemaps = [
  { k: 'vector' as const, n: '矢量', img: vectorImg },
  { k: 'imagery' as const, n: '影像', img: imageryImg },
]

const open = computed({
  get: () => props.open ?? false,
  set: (value: boolean) => emit('update:open', value),
})
const { hiddenLayers } = storeToRefs(useChainStore())

/** 勾选状态直接跟随地图实际显隐（含塘口默认隐藏、KPI 图层开关等），避免面板与实际不一致 */
const layers = computed<LayerRow[]>(() => {
  const base: LayerRow[] = MAP_LAYERS.map(item => ({
    ...item,
    on: !hiddenLayers.value.includes(item.k),
  }))
  // 永久基本农田等目录服务归入「养 · 健康养殖」，开关仍由 catalog 独立控制
  const catalogRows: LayerRow[] = catalogLayers.map(layer => ({
    k: `catalog:${layer.id}`,
    n: layer.name,
    g: '养 · 健康养殖',
    seg: 'breed',
    src: layer.source,
    c: layer.color,
    on: props.catalog?.[layer.id] ?? false,
    catalogId: layer.id,
  }))
  return [...base, ...catalogRows]
})

const groups = computed(() => {
  const result: Array<{ name: string; items: MapLayerItem[] }> = []
  layers.value.forEach(layer => {
    let group = result.find(item => item.name === layer.g)
    if (!group) {
      group = { name: layer.g, items: [] }
      result.push(group)
    }
    group.items.push(layer)
  })
  return result
})

function onLayerChange(layer: LayerRow, value: string | number | boolean) {
  if (layer.catalogId) emit('catalog', layer.catalogId, Boolean(value))
  else emit('toggle', layer.k, Boolean(value), layer.n)
}

function onBasemap(value: string | number | boolean | undefined) {
  if (value === 'vector' || value === 'imagery') emit('basemap', value)
}

function onXt(value: string | number | boolean) {
  emit('xt', Boolean(value))
}
</script>
