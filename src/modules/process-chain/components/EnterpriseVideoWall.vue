<template>
  <HlsVideoWall
    :cameras="cameras"
    :layouts="[1, 2]"
    title="视频监控"
    auto-layout
    :show-bar="showBar"
    :show-title="showTitle"
  />
</template>

<script setup lang="ts">
import HlsVideoWall from '@/components/video/HlsVideoWall.vue'
import type { CompanyCamera } from '../company-cameras'

withDefaults(
  defineProps<{ cameras: CompanyCamera[]; showBar?: boolean; showTitle?: boolean }>(),
  { showBar: true, showTitle: true },
)
</script>
