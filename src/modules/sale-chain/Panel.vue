<template>
  <Teleport v-if="mounted" to="#stage">
    <div id="chain-panel-left" class="cp-topic-side">
      <PanelShell class="cp-topic-panel cp-ratio" style="--panel-ratio: 628" title="市场销售" body-class="cp-body cp-salebody">
        <template #header-extra>
          <span class="cp-topic-pill">{{ viewData.year }} <i class="cp-caret" /></span>
        </template>
        <div class="cp-topic-body">
          <KpiGrid class="cp-topic-kpis" :items="viewData.kpis" :icons="SALE_KPI_ICONS" />

          <BlockTitle class="topic-block-title" title="当日销售价格指导">
            <template #action>
              <span class="cp-topic-pill">{{ viewData.priceGuide.month }} <i class="cp-caret" /></span>
            </template>
          </BlockTitle>
          <PriceGuide :guide="viewData.priceGuide" />
        </div>
      </PanelShell>

      <PanelShell class="cp-topic-panel cp-ratio" style="--panel-ratio: 310" title="销售行情走势" body-class="cp-body cp-salebody">
        <template #header-extra>
          <span class="cp-topic-pill">{{ viewData.priceTrend.range }} <i class="cp-caret" /></span>
        </template>
        <div class="cp-topic-body">
          <TrendLine
            :labels="viewData.priceTrend.labels"
            :values="viewData.priceTrend.values"
            color="#2371F7"
            :min="30.5"
            :max="32"
            :interval="0.5"
            :axis-font-size="14"
          />
        </div>
      </PanelShell>
    </div>
  </Teleport>

  <div class="cp-topic-side cp-topic-host">
    <PanelShell class="cp-topic-panel cp-ratio" style="--panel-ratio: 270" title="市场波动预警" body-class="cp-body cp-salebody">
      <template #header-extra>
        <div class="cp-topic-tabs">
          <button type="button" class="is-active" @click="videoRef?.toggleFullscreen()">全屏</button>
        </div>
      </template>
      <div class="cp-topic-body">
        <HlsVideoWall
          ref="videoRef"
          v-if="MARKET_CAMERAS.length"
          :cameras="MARKET_CAMERAS"
          :layouts="[1]"
          :show-title="false"
          :show-bar="false"
          auto-layout
        />
      </div>
    </PanelShell>

    <PanelShell class="cp-topic-panel cp-ratio" style="--panel-ratio: 350" title="市场分析" body-class="cp-body cp-salebody">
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
        <span class="cp-topic-pill">近7天 <i class="cp-caret" /></span>
      </template>
      <div class="cp-topic-body">
        <MarketAnalysis :analysis="currentAnalysis" />
      </div>
    </PanelShell>

    <PanelShell class="cp-topic-panel cp-ratio" style="--panel-ratio: 310" title="市场推广" body-class="cp-body cp-salebody">
      <template #header-extra>
        <div class="cp-topic-tabs">
          <button
            v-for="tab in viewData.promotion.tabs"
            :key="tab"
            type="button"
            :class="{ 'is-active': promoTab === tab }"
            @click="promoTab = tab"
          >{{ tab }}</button>
        </div>
      </template>
      <div class="cp-topic-body">
        <div class="cp-topic-photo">
          <PhotoPair fill :photos="currentPromo.photos" :resolve="resolveSaleImage" />
        </div>
        <TagRows :rows="currentPromo.rows" label-width="156px" />
      </div>
    </PanelShell>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import KpiGrid from '@/components/data-widgets/KpiGrid.vue'
import PanelShell from '@/components/panel/PanelShell.vue'
import BlockTitle from '@/components/panel/BlockTitle.vue'
import PhotoPair from '@/components/data-widgets/PhotoPair.vue'
import TagRows from '@/components/data-widgets/TagRows.vue'
import TrendLine from '@/components/charts/TrendLine.vue'
import HlsVideoWall from '@/components/video/HlsVideoWall.vue'
import '@/styles/topic-panel.css'
import { resolveSaleImage, SALE_KPI_ICONS } from './assets'
import { SALE_FIGMA_DATA } from './figmaData'
import { createSalePrices, createSaleWarnings, getSaleDay } from './priceData'
import { useSaleChain } from './useSaleChain'
import PriceGuide from './components/PriceGuide.vue'
import MarketAnalysis from './components/MarketAnalysis.vue'

/** 张沟检测市场的监控点（编号与视频平台 cameraIndexCode 一致） */
const MARKET_CAMERAS = [{ code: '42900401001320002282', name: '张沟检测市场' }]

const mounted = ref(false)
const videoRef = ref<InstanceType<typeof HlsVideoWall> | null>(null)
const saleDay = ref(getSaleDay())
const saleDayTimer = window.setInterval(() => {
  saleDay.value = getSaleDay()
}, 1000)
onUnmounted(() => window.clearInterval(saleDayTimer))
onMounted(() => {
  mounted.value = true
})

/** 保留真实接口加载口子：后续接入后端数据时可从 apiData 覆盖 SALE_FIGMA_DATA 对应字段 */
const { data: _apiData } = useSaleChain()
const viewData = computed(() => ({
  ...SALE_FIGMA_DATA,
  ...createSalePrices(saleDay.value),
  warnings: createSaleWarnings(saleDay.value),
}))

const analysisTabs = ['国内', '出口'] as const
const analysisTab = ref<(typeof analysisTabs)[number]>('国内')
const currentAnalysis = computed(() =>
  analysisTab.value === '国内'
    ? viewData.value.marketAnalysis.domestic
    : viewData.value.marketAnalysis.export,
)

const promoTab = ref<'市场拓展' | '品牌推广'>('市场拓展')
const currentPromo = computed(() =>
  promoTab.value === '市场拓展'
    ? viewData.value.promotion.expansion
    : viewData.value.promotion.brand,
)
</script>
