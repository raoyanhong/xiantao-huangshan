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

  <section v-show="open" class="layer-panel" aria-labelledby="layer-panel-title">
    <div class="layer-heading">
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="m12 3 9 5-9 5-9-5 9-5ZM3 12l9 5 9-5M3 16l9 5 9-5" />
      </svg>
      <h3 id="layer-panel-title">图层管理</h3>
      <button type="button" title="关闭" aria-label="关闭" @click="open = false">×</button>
    </div>
    <div class="layer-body">
      <h4 class="basemap-heading">底图</h4>
      <div class="basemap-options">
        <button
          v-for="item in basemaps"
          :key="item.k"
          type="button"
          :aria-pressed="mode === item.k"
          :disabled="!!switching && mode !== item.k"
          @click="emit('basemap', item.k)"
        >
          <img :src="item.img" alt="" />
          <span>{{ item.n }}</span>
        </button>
      </div>
      <label class="layer-row">
        <input type="checkbox" :checked="xt" @change="onXtChange" />
        <span>仙桃 0.5m 影像</span><small>按需加载</small>
      </label>
      <ul class="layer-tree">
        <li v-for="group in groups" :key="group.name">
          <details open>
            <summary>
              <svg class="layer-arrow" viewBox="0 0 12 12" aria-hidden="true">
                <path d="M4 2.5 8.2 6 4 9.5" />
              </svg>
              <strong>{{ group.name }}</strong>
              <small>共 {{ group.items.length }} 个</small>
            </summary>
            <ul class="layer-tree layer-children">
              <li v-for="layer in group.items" :key="layer.k">
                <label class="layer-row" :title="layer.n">
                  <input type="checkbox" :checked="layer.on" @change="onLayerChange(layer, $event)" />
                  <i v-if="layer.c" class="layer-dot" :style="{ background: layer.c }" aria-hidden="true"></i>
                  <span>{{ layer.n }}</span><small v-if="layer.src">{{ layer.src }}</small>
                </label>
              </li>
            </ul>
          </details>
        </li>
      </ul>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, nextTick } from 'vue'
import { storeToRefs } from 'pinia'
import { MAP_LAYERS, type MapLayerItem } from './config'
import { ADMINISTRATIVE_LAYERS, CATALOG_LAYERS } from './catalog'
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
interface LayerRow extends Pick<MapLayerItem, 'k' | 'n' | 'g' | 'src' | 'c' | 'on'> {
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
    src: layer.source,
    c: layer.color,
    on: props.catalog?.[layer.id] ?? false,
    catalogId: layer.id,
  }))
  const administrativeRows: LayerRow[] = ADMINISTRATIVE_LAYERS.map(layer => ({
    k: `catalog:${layer.id}`,
    n: layer.name,
    g: '图数融合',
    src: '',
    c: '',
    on: props.catalog?.[layer.id] ?? false,
    catalogId: layer.id,
  }))
  return [...administrativeRows, ...base, ...catalogRows]
})

const groups = computed(() => {
  const result: Array<{ name: string; items: LayerRow[] }> = []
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

async function onLayerChange(layer: LayerRow, event: Event) {
  const input = event.target as HTMLInputElement
  if (layer.catalogId) emit('catalog', layer.catalogId, input.checked)
  else emit('toggle', layer.k, input.checked, layer.n)
  // 图层初始化被拒绝时，将原生复选框同步回地图状态。
  await nextTick()
  input.checked = layers.value.find(item => item.k === layer.k)?.on ?? false
}

async function onXtChange(event: Event) {
  const input = event.target as HTMLInputElement
  emit('xt', input.checked)
  await nextTick()
  input.checked = props.xt ?? false
}
</script>

<style scoped src="./layer-panel.css"></style>
