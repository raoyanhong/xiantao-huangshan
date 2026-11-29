<template>
  <div class="cp-wx">
    <div class="cp-wx-now">
      <div class="cp-wx-ico"><img :src="rainIcon" alt="" :title="description" aria-hidden="true" /></div>
      <div class="cp-wx-temp">
        <b>{{ current.temperature.toFixed(1) }}</b><small>°C</small><span>{{ description }}</span>
      </div>
      <div class="cp-wx-meta">
        <span>{{ view.location }}</span><em>{{ formatTime(current.time) }}</em>
      </div>
    </div>

    <div class="cp-wx-grid">
      <div v-for="cell in cells" :key="cell.label" :class="`cp-wx-tone-${cell.tone}`">
        <span>{{ cell.label }}</span><b>{{ cell.value }}</b><i>{{ cell.unit }}</i>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { toast } from '@/utils/toast'
import rainIcon from '@/assets/image/farm/weather-light-rain.png'
import type { WeatherData } from '../types'
import { weatherInfo, windDirectionName } from '../weather'

const props = defineProps<{
  /** 直连失败时的兜底快照 */
  fallback: WeatherData
}>()

interface OpenMeteoResponse {
  current: {
    time: string
    temperature_2m: number
    relative_humidity_2m: number
    apparent_temperature: number
    precipitation: number
    weather_code: number
    surface_pressure: number
    wind_speed_10m: number
    wind_direction_10m: number
  }
  daily: {
    time: string[]
    weather_code: number[]
    temperature_2m_max: number[]
    temperature_2m_min: number[]
    precipitation_probability_max: number[]
    wind_speed_10m_max: number[]
  }
}

const API = 'https://api.open-meteo.com/v1/forecast'
  + `?latitude=${props.fallback.latitude}&longitude=${props.fallback.longitude}`
  + '&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,surface_pressure,wind_speed_10m,wind_direction_10m'
  + '&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,wind_speed_10m_max'
  + '&timezone=Asia%2FShanghai&forecast_days=7'

const view = ref<WeatherData>(props.fallback)
const fetching = ref(false)
let lastLoaded = 0
let requestSeq = 0
let controller: AbortController | undefined
let timer: number | undefined

const current = computed(() => view.value.current)
const description = computed(() => weatherInfo(current.value.weatherCode)[0])

/** 设计稿逐格配色：蓝 / 绿 / 橙 / 红 / 橙 / 紫 */
const cells = computed(() => [
  { label: '相对湿度', value: current.value.humidity, unit: '%', tone: 'blue' },
  { label: '气压', value: current.value.pressure, unit: 'hPa', tone: 'green' },
  { label: '风速', value: current.value.windSpeed, unit: 'km/h', tone: 'orange' },
  { label: '体感温度', value: current.value.apparentTemperature, unit: '℃', tone: 'red' },
  { label: '当前降水', value: current.value.precipitation, unit: 'mm', tone: 'orange' },
  { label: '风向', value: current.value.windDirection, unit: `° ${windDirectionName(current.value.windDirection)}`, tone: 'purple' },
])

function formatTime(value: string) {
  return value.replace('T', ' ')
}

async function loadWeather(force = false) {
  if (!force && view.value.live && Date.now() - lastLoaded < 600_000) return

  const seq = ++requestSeq
  fetching.value = true
  controller = new AbortController()
  timer = window.setTimeout(() => controller?.abort(), 6500)

  try {
    const response = await fetch(API, { cache: 'no-store', mode: 'cors', credentials: 'omit', signal: controller.signal })
    window.clearTimeout(timer)
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    const payload = (await response.json()) as OpenMeteoResponse
    if (!payload.current || !payload.daily?.time) throw new Error('bad payload')
    if (seq !== requestSeq) return

    view.value = {
      ...props.fallback,
      live: true,
      current: {
        time: payload.current.time,
        temperature: payload.current.temperature_2m,
        apparentTemperature: payload.current.apparent_temperature,
        humidity: payload.current.relative_humidity_2m,
        precipitation: payload.current.precipitation,
        weatherCode: payload.current.weather_code,
        pressure: payload.current.surface_pressure,
        windSpeed: payload.current.wind_speed_10m,
        windDirection: payload.current.wind_direction_10m,
      },
      daily: payload.daily.time.map((date, index) => ({
        date,
        weatherCode: payload.daily.weather_code[index],
        tempMax: payload.daily.temperature_2m_max[index],
        tempMin: payload.daily.temperature_2m_min[index],
        precipitationProbability: payload.daily.precipitation_probability_max[index],
        windMax: payload.daily.wind_speed_10m_max[index],
      })),
    }
    lastLoaded = Date.now()
    if (force) toast(`仙桃实时气象已更新 · ${formatTime(payload.current.time)}`)
  } catch (error) {
    window.clearTimeout(timer)
    if (seq !== requestSeq) return
    console.warn('[气象] 实时接口不可用，回落内置快照：', error)
    if (force) toast('实时气象未取到，已显示内置快照')
  } finally {
    if (seq === requestSeq) fetching.value = false
  }
}

onMounted(() => {
  void loadWeather()
})

onBeforeUnmount(() => {
  requestSeq += 1
  window.clearTimeout(timer)
  controller?.abort()
})
</script>
