import { ref } from 'vue'
import { getIndustryScale } from '@/api/modules/industry-scale'
import type { IndustryScaleData } from './types'

/** 产业规模面板取数。 */
export function useIndustryScale() {
  const data = ref<IndustryScaleData | null>(null)
  const loading = ref(false)
  const error = ref<string | null>(null)

  async function load() {
    loading.value = true
    error.value = null
    try {
      data.value = await getIndustryScale()
    } catch (e) {
      error.value = e instanceof Error ? e.message : '产业规模数据加载失败'
    } finally {
      loading.value = false
    }
  }

  void load()

  return { data, loading, error, reload: load }
}
