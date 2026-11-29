import { ref } from 'vue'
import { env } from '@/config/env'
import { getFarmChain } from '@/api/modules/farm-chain'
import { getIotWaterQualityData } from '@/api/modules/iot-water-quality'
import { getWeather } from '@/api/modules/weather'
import type { FarmChainData } from './types'

/** 「养」面板取数：底数 / 尾水本地快照 + 实时气象 + 物联水质设备最新上报值。 */
export function useFarmChain() {
  const data = ref<FarmChainData | null>(null)
  const loading = ref(false)
  const error = ref<string | null>(null)
  /** 水质接口失败时保留本地数据，并给出轻量提示 */
  const waterQualityError = ref<string | null>(null)
  let requestSeq = 0

  async function load() {
    const current = ++requestSeq
    loading.value = true
    error.value = null
    waterQualityError.value = null

    const basePromise = getFarmChain()
    // 与基础数据并行发起：接口不可用时只回退水质，不拖慢面板首屏
    const livePromise = env.iotWaterQuality.enabled
      ? basePromise
          .then(base => getIotWaterQualityData(base.waterQuality.thresholds))
          .catch(() => null)
      : Promise.resolve(null)
    // 气象独立并行拉取；失败只留空壳，不展示写死数值
    const weatherPromise = getWeather().catch(() => null)

    try {
      const base = await basePromise
      if (current !== requestSeq) return
      data.value = base

      const [live, weather] = await Promise.all([livePromise, weatherPromise])
      if (current !== requestSeq) return
      if (weather) {
        data.value = { ...data.value, weather }
      }
      if (live) {
        data.value = { ...data.value, waterQuality: live }
      } else if (env.iotWaterQuality.enabled) {
        waterQualityError.value = '物联水质接口不可用，当前显示本地数据'
      }
    } catch (e) {
      if (current === requestSeq) error.value = e instanceof Error ? e.message : '健康养殖数据加载失败'
    } finally {
      if (current === requestSeq) loading.value = false
    }
  }

  void load()

  return { data, loading, error, waterQualityError, reload: load }
}
