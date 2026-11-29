import { ref } from 'vue'
import { getSeedChain } from '@/api/modules/seed-chain'
import type { SeedChainData } from './types'

/** 「种」面板取数。 */
export function useSeedChain() {
  const data = ref<SeedChainData | null>(null)
  const loading = ref(false)
  const error = ref<string | null>(null)

  async function load() {
    loading.value = true
    error.value = null
    try {
      data.value = await getSeedChain()
    } catch (e) {
      error.value = e instanceof Error ? e.message : '种苗繁育数据加载失败'
    } finally {
      loading.value = false
    }
  }

  void load()

  return { data, loading, error, reload: load }
}
