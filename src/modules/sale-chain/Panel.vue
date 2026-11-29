<template>
  <Teleport to="#stage" defer>
    <div v-if="data" id="chain-panel-left" class="cp-topic-side">
      <PanelShell class="cp-topic-panel" title="市场销售" body-class="cp-body cp-salebody">
        <template #header-extra>
          <span class="cp-topic-pill">2026年 ▾</span>
        </template>
        <div class="cp-topic-body">
          <KpiGrid class="cp-topic-kpis" :items="data.kpis" :icons="SALE_KPI_ICONS" />

          <div class="cp-topic-subhead">
            <span>当日销售价格指导</span>
            <span class="cp-topic-pill">{{ data.priceGuide.month }} ▾</span>
          </div>
          <PriceGuide :guide="data.priceGuide" />
        </div>
      </PanelShell>

      <PanelShell class="cp-topic-panel cp-topic-grow" title="销售行情走势" body-class="cp-body cp-salebody">
        <template #header-extra>
          <span class="cp-topic-pill">{{ data.priceTrend.range }} ▾</span>
        </template>
        <div class="cp-topic-body">
          <TrendLine :labels="data.priceTrend.labels" :values="data.priceTrend.values" :max="30" :interval="5" />
        </div>
      </PanelShell>
    </div>
    <div v-else-if="error" class="cp-note">{{ error }}</div>
  </Teleport>

  <div v-if="data" class="cp-topic-side cp-topic-host">
    <PanelShell class="cp-topic-panel" title="市场波动预警" body-class="cp-body cp-salebody">
      <div class="cp-topic-body">
        <WarningList :warnings="data.warnings" />
      </div>
    </PanelShell>

    <PanelShell class="cp-topic-panel" title="市场分析" body-class="cp-body cp-salebody">
      <template #header-extra>
        <div class="cp-topic-tabs">
          <button
            v-for="tab in analysisTabs"
            :key="tab"
            type="button"
            :class="{ 'is-active': analysisTab === tab }"
            @click="analysisTab = tab"
          >{{ tab }}</button>
        </div>
        <span class="cp-topic-pill is-plain">近7天 ▾</span>
      </template>
      <div class="cp-topic-body">
        <MarketAnalysis :analysis="{ ...data.marketAnalysis, rank: rankRows }" />
      </div>
    </PanelShell>

    <PanelShell class="cp-topic-panel cp-topic-grow" title="市场推广" body-class="cp-body cp-salebody">
      <template #header-extra>
        <div class="cp-topic-tabs">
          <button
            v-for="tab in data.promotion.tabs"
            :key="tab"
            type="button"
            :class="{ 'is-active': promoTab === tab }"
            @click="promoTab = tab"
          >{{ tab }}</button>
        </div>
      </template>
      <div class="cp-topic-body">
        <div class="cp-topic-photo">
          <PhotoPair fill :photos="promoPhotos.slice(0, 1)" :resolve="resolveSaleImage" />
        </div>
        <TagRows :rows="promoRows" />
      </div>
    </PanelShell>
  </div>
  <div v-else-if="error" class="cp-note">{{ error }}</div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import KpiGrid from '@/components/data-widgets/KpiGrid.vue'
import PanelShell from '@/components/panel/PanelShell.vue'
import PhotoPair from '@/components/data-widgets/PhotoPair.vue'
import TagRows from '@/components/data-widgets/TagRows.vue'
import TrendLine from '@/components/charts/TrendLine.vue'
import '@/styles/topic-panel.css'
import { resolveSaleImage, SALE_KPI_ICONS } from './assets'
import { useSaleChain } from './useSaleChain'
import PriceGuide from './components/PriceGuide.vue'
import WarningList from './components/WarningList.vue'
import MarketAnalysis from './components/MarketAnalysis.vue'

const { data, error } = useSaleChain()

const analysisTabs = ['国内', '出口'] as const
const analysisTab = ref<(typeof analysisTabs)[number]>('国内')

/** 出口页签复用真实出口国家数据，避免另造内容 */
const rankRows = computed(() => {
  if (analysisTab.value === '国内') return data.value?.marketAnalysis.rank ?? []
  const list = data.value?.exportCountries ?? []
  const max = Math.max(1, ...list.map(item => item.tons))
  return list.slice(0, 3).map((item, index) => ({
    badge: `TOP${index + 1}`,
    name: item.country,
    value: String(item.tons),
    unit: '吨',
    percent: Math.round((item.tons / max) * 100),
  }))
})

const promoTab = ref('市场拓展')
const promoPhotos = computed(() =>
  promoTab.value === '市场拓展'
    ? data.value?.marketExpansion.photos ?? []
    : data.value?.brandPromotion.photos ?? [],
)

function promoTone(note: string) {
  if (note.includes('直营')) return 'red' as const
  if (note.includes('上半年')) return 'green' as const
  if (note.includes('全国')) return 'blue' as const
  return undefined
}

const promoRows = computed(() => {
  const rows = promoTab.value === '市场拓展'
    ? data.value?.marketExpansion.details ?? []
    : data.value?.brandPromotion.details ?? []
  return rows.slice(0, 3).map(item => ({
    label: item.label,
    value: item.value,
    tag: item.note,
    tone: promoTone(item.note),
  }))
})
</script>
