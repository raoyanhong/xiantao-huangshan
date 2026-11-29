<template>
  <section class="card grow">
    <div class="card-head">
      <h2>品牌价值<span class="h-sep">｜</span><span class="h-sub">中国黄鳝之都 · 荣誉与推广</span></h2>
    </div>
    <div class="card-body">
      <template v-if="data">
        <div class="kpi-hero">
          <div>
            <span class="kl">品牌价值</span>
            <b class="kv">{{ data.brandValue.value }}<small>{{ data.brandValue.unit }}</small></b>
          </div>
          <span class="kpi-badge">{{ data.brandValue.badge }}</span>
        </div>

        <div class="honor-list">
          <div v-for="honor in data.honors" :key="honor.badge" class="honor">
            <i>{{ honor.badge }}</i><span>{{ honor.text }}</span>
          </div>
        </div>

        <div class="mini-grid">
          <div v-for="item in data.highlights" :key="item.label">
            <b>{{ item.value }}<small v-if="item.unit">{{ item.unit }}</small></b>
            <span>{{ item.label }}</span>
          </div>
        </div>

        <div class="lp-chan">
          <div class="lp-tickhead">
            <span>合作渠道</span><em>品牌直供 · 连锁商超 · 商标横向轮播</em>
          </div>
          <ChannelMarquee :channels="data.channels" />
        </div>

        <div class="lp-tick">
          <div class="lp-tickhead">
            <span>价格指数</span><em>规格 大/中/小 · 各批发市场 · 元/斤</em>
          </div>
          <PriceTicker :items="data.priceTicker" />
        </div>
      </template>

      <div v-else-if="error" class="notice">{{ error }}</div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { useBrand } from './useBrand'
import ChannelMarquee from './components/ChannelMarquee.vue'
import PriceTicker from './components/PriceTicker.vue'

const { data, error } = useBrand()
</script>
