<template>
  <section class="card grow">
    <div class="card-head">
      <h2>产业规模<span class="h-sep">｜</span><span class="h-sub">全市黄鳝养殖基底</span></h2>
      <button v-if="data" class="text-button" type="button" @click="dialogOpen = true">查看全部</button>
    </div>
    <div class="card-body">
      <template v-if="data">
        <ScaleGrid :scales="data.scales" />
        <VillageRank
          :items="data.villageRank"
          :total="data.meta.villageListed"
          :dimension="data.rankDimension || '村组'"
        />
        <VillageRankDialog
          :open="dialogOpen"
          :items="data.villageRank"
          :meta="data.meta"
          :dimension="data.rankDimension || '村组'"
          @close="dialogOpen = false"
        />
      </template>
      <div v-else-if="error" class="notice">{{ error }}</div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useIndustryScale } from './useIndustryScale'
import ScaleGrid from './components/ScaleGrid.vue'
import VillageRank from './components/VillageRank.vue'
import VillageRankDialog from './components/VillageRankDialog.vue'

const { data, error } = useIndustryScale()
const dialogOpen = ref(false)
</script>
