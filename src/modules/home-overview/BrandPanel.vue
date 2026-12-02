<template>
  <aside id="left-wing" class="wing home-wing" :class="{ dark: isDark }" aria-label="一品牌">
    <PanelShell title="一品牌" class="brand-card" body-class="brand-body">
        <!-- 品牌价值 -->
        <section class="brand-hero" aria-label="品牌价值">
          <div class="hero-top">
            <img class="hero-medal" :src="medalBig" alt="品牌价值奖章" />
            <div class="hero-info">
              <span class="hero-lab t-title">品牌价值</span>
              <div class="hero-num">
                <b class="t-num t-num--accent">306.51</b><span class="t-unit">亿元</span>
              </div>
            </div>
          </div>
          <div class="hero-city">
            <img class="hero-wave" :src="waveIcon" alt="" />
            <strong class="t-title">中国黄鳝之都</strong>
          </div>
        </section>

        <!-- 区域公用品牌 -->
        <section class="brand-honor" aria-label="区域公用品牌荣誉">
          <img class="laurel" :src="leafLeft" alt="" />
          <div class="honor-copy">
            <b class="honor-title t-title">TOP100</b>
            <span class="honor-line t-sub">2024 中国地理标志农产品(水产)</span>
            <span class="honor-line t-sub">区域公用品牌</span>
          </div>
          <img class="laurel" :src="leafRight" alt="" />
        </section>

        <!-- 金奖 -->
        <section class="brand-honor honor-gold" aria-label="金奖荣誉">
          <img class="laurel" :src="leafLeft" alt="" />
          <img class="award" :src="awardIcon" alt="金奖奖杯" />
          <div class="honor-copy">
            <b class="honor-title t-title">2025 金奖</b>
            <span class="honor-line t-sub">水产地理标志区域公用品牌博览会</span>
          </div>
          <img class="laurel" :src="leafRight" alt="" />
        </section>

        <!-- 品牌推广 -->
        <ul class="promo-rows" aria-label="品牌推广成果">
          <li v-for="(row, index) in promoRows" :key="index" class="promo">
            <img :src="row.icon" alt="" />
            <span class="p-txt t-title">{{ row.label }}</span>
            <b class="p-num t-num t-num--accent">{{ row.value }}</b>
            <span v-if="row.unit" class="p-unit t-unit">{{ row.unit }}</span>
            <span v-if="row.note" class="p-note t-title">{{ row.note }}</span>
          </li>
        </ul>

        <PriceTicker />

        <!-- 合作知名品牌 -->
        <section class="logo-block" aria-label="合作知名品牌">
          <BlockTitle title="合作知名品牌" />
          <ul class="logo-grid">
            <li v-for="brand in brands" :key="brand.name" class="logo-tile">
              <img :src="brand.logo" :alt="brand.name" />
              <span class="t-name">{{ brand.name }}</span>
            </li>
          </ul>
        </section>
    </PanelShell>
  </aside>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useThemeStore } from '@/stores/theme'
import PanelShell from '@/components/panel/PanelShell.vue'
import BlockTitle from '@/components/panel/BlockTitle.vue'
import PriceTicker from './PriceTicker.vue'
import medalLight from '../../../image/medal.png'
import medalDark from '../../../image/medal-dark.png'
import waveLight from '../../../image/wave.png'
import waveDark from '../../../image/wave-dark.png'
import awardIcon from '../../../image/award.png'
import leafLeft from '../../../image/leaf_transparent_left.png'
import leafRight from '../../../image/leaf_transparent_right.png'
import promoIcon1 from '../../../image/品牌推广.png'
import promoIcon2 from '../../../image/参加全国性展会.png'
import promoIcon3 from '../../../image/联合国新春活动.png'
import promoIcon4 from '../../../image/合作知名品牌.png'
import logo1 from '../../../image/良品铺子.png'
import logo2 from '../../../image/永辉超市.png'
import logo3 from '../../../image/山姆会员商店.png'
import logo4 from '../../../image/盒马鲜生.png'

const theme = useThemeStore()
const isDark = computed(() => theme.mode === 'dark')
const medalBig = computed(() => (isDark.value ? medalDark : medalLight))
const waveIcon = computed(() => (isDark.value ? waveDark : waveLight))

interface PromoRow {
  icon: string
  label: string
  value: string
  unit: string
  note: string
}

interface BrandLogo {
  name: string
  logo: string
}

const promoRows: PromoRow[] = [
  { icon: promoIcon1, label: '品牌推广', value: '20+', unit: '座', note: '城市' },
  { icon: promoIcon2, label: '参加全国性展会', value: '20+', unit: '场', note: '' },
  { icon: promoIcon3, label: '亮相', value: '2026', unit: '年', note: '联合国新春活动' },
  { icon: promoIcon4, label: '合作知名品牌', value: '30+', unit: '个', note: '' },
]

const brands: BrandLogo[] = [
  { name: '良品铺子', logo: logo1 },
  { name: '永辉超市', logo: logo2 },
  { name: '山姆会员商店', logo: logo3 },
  { name: '盒马鲜生', logo: logo4 },
]
</script>

<style scoped lang="scss" src="./BrandPanel.scss"></style>
