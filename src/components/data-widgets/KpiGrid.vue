<template>
  <div class="cp-kpis" :class="{ 'cp-kpis-icon': icons?.length, 'cp-kpis-single': single }">
    <div v-for="(item, i) in items" :key="item.label" class="cp-kpi">
      <template v-if="icons?.length">
        <img class="cp-kpi-ico" :src="icons[i]" alt="" />
        <div class="cp-kpi-main">
          <b>{{ item.value }}<small v-if="item.unit">{{ item.unit }}</small></b>
          <span>{{ item.label }}</span>
        </div>
      </template>
      <template v-else>
        <b>{{ item.value }}<small v-if="item.unit">{{ item.unit }}</small></b>
        <span>{{ item.label }}</span>
      </template>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { KpiItem } from '@/api/types'

defineProps<{
  items: KpiItem[]
  /** 传入图标后切换为图标指标版式 */
  icons?: string[]
  /** 单列版式：一项一行（健康养殖 / 种苗繁育共用） */
  single?: boolean
}>()
</script>
