import { ref } from 'vue'
import { getProcessChain } from '@/api/modules/process-chain'
import type { ProcessChainData } from './types'

/** 「加」面板取数。 */
export function useProcessChain() {
  const data = ref<ProcessChainData | null>(null)
  const loading = ref(false)
  const error = ref<string | null>(null)

  async function load() {
    loading.value = true
    error.value = null
    try {
      data.value = await getProcessChain()
    } catch (e) {
      error.value = e instanceof Error ? e.message : '精深加工数据加载失败'
    } finally {
      loading.value = false
    }
  }

  void load()

  return { data, loading, error, reload: load }
}
