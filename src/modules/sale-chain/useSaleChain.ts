import { ref } from 'vue'
import { getSaleChain } from '@/api/modules/sale-chain'
import type { SaleChainData } from './types'

/** 「销」面板取数。 */
export function useSaleChain() {
  const data = ref<SaleChainData | null>(null)
  const loading = ref(false)
  const error = ref<string | null>(null)

  async function load() {
    loading.value = true
    error.value = null
    try {
      data.value = await getSaleChain()
    } catch (e) {
      error.value = e instanceof Error ? e.message : '市场销售数据加载失败'
    } finally {
      loading.value = false
    }
  }

  void load()

  return { data, loading, error, reload: load }
}
