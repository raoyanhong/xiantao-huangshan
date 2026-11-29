import { ref } from 'vue'
import { getServiceChain } from '@/api/modules/service-chain'
import type { ServiceChainData } from './types'

/** 「服」面板取数。 */
export function useServiceChain() {
  const data = ref<ServiceChainData | null>(null)
  const loading = ref(false)
  const error = ref<string | null>(null)

  async function load() {
    loading.value = true
    error.value = null
    try {
      data.value = await getServiceChain()
    } catch (e) {
      error.value = e instanceof Error ? e.message : '产业服务数据加载失败'
    } finally {
      loading.value = false
    }
  }

  void load()

  return { data, loading, error, reload: load }
}
