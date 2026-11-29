<template>
  <div class="cp-wx">
    <template v-if="current">
      <div class="cp-wx-now">
        <div class="cp-wx-ico"><WeatherIcon :code="current.weatherCode" :size="56" /></div>
        <div class="cp-wx-temp">
          <b>{{ current.temperature.toFixed(1) }}</b><small>°C</small><span>{{ description }}</span>
        </div>
        <div class="cp-wx-meta">
          <span>{{ weather.location }}</span><em>{{ formatTime(current.time) }}</em>
        </div>
      </div>

      <div class="cp-wx-grid">
        <div v-for="cell in cells" :key="cell.label" :class="`cp-wx-tone-${cell.tone}`">
          <span>{{ cell.label }}</span>
          <span class="cp-wx-unit">
            <b>{{ cell.value }}</b>
            <i :class="cell.unitClass">{{ cell.unit }}</i>
            <i v-if="cell.suffix" class="cp-wx-suffix">{{ cell.suffix }}</i>
          </span>
        </div>
      </div>
    </template>
    <div v-else class="cp-wx-empty">实时气象暂不可用</div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import WeatherIcon from './WeatherIcon.vue'
import type { WeatherData } from '../types'
import { weatherInfo, windDirectionName } from '../weather'

const props = defineProps<{
  /** 实时接口返回的观测数据；无数据时 current 为 null */
  weather: WeatherData
}>()

const current = computed(() => props.weather.current)
const description = computed(() => weatherInfo(current.value?.weatherCode ?? 0)[0])

/** 设计稿逐格配色：蓝 / 绿 / 橙 / 红 / 橙 / 紫 */
const cells = computed(() => {
  const now = props.weather.current
  if (!now) return []
  return [
    { label: '相对湿度', value: now.humidity, unit: '%', tone: 'blue' },
    { label: '气压', value: now.pressure, unit: 'hPa', tone: 'green' },
    { label: '风速', value: now.windSpeed, unit: 'km/h', tone: 'orange' },
    { label: '体感温度', value: now.apparentTemperature, unit: '℃', tone: 'red' },
    { label: '当前降水', value: now.precipitation, unit: 'mm', tone: 'orange' },
    {
      label: '风向',
      value: now.windDirection,
      unit: '°',
      unitClass: 'cp-wx-degree',
      suffix: windDirectionName(now.windDirection),
      tone: 'purple',
    },
  ]
})

function formatTime(value: string) {
  return value.replace('T', ' ')
}
</script>

<style scoped>
.cp-wx-empty {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;
  color: #6a8aa8;
  font-size: 16px;
}
body.dark .cp-wx-empty {
  color: #9fc4e2;
}
</style>
