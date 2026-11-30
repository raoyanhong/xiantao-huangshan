<template>
  <div id="filterbar">
    <div class="filter-group">
      <select :value="selected" @change="onChange">
        <option>全市</option>
        <option v-if="selected !== '全市' && !hasTown(selected)" :value="selected">
          {{ selected }}
        </option>
        <option v-for="name in townNames" :key="name" :value="name">{{ name }}</option>
      </select>
      <select>
        <option>2026年 · 第4季度</option>
        <option>2026年 · 第3季度</option>
        <option>2026年 · 上半年</option>
      </select>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { HS_API_ENABLED, getMemberApplyDistricts } from '@/api/hs-api'
import { TOWNS } from './config'

defineProps<{
  /** 当前区域名称，「全市」表示全域 */
  selected: string
}>()

const emit = defineEmits<{
  select: [name: string]
}>()

/** 镇街选项：真实接口优先，失败保留本地 6 镇 */
const townNames = ref(TOWNS.map(item => item.n))

onMounted(async () => {
  if (!HS_API_ENABLED) return
  try {
    const list = await getMemberApplyDistricts()
    const names = (Array.isArray(list) ? list : []).filter(name => typeof name === 'string' && name.trim() && name !== '全市')
    if (names.length) townNames.value = Array.from(new Set(names.map(name => name.trim())))
  } catch {
    // 接口不可达时保持本地选项
  }
})

function hasTown(name: string) {
  return townNames.value.includes(name)
}

function onChange(event: Event) {
  emit('select', (event.target as HTMLSelectElement).value)
}
</script>
