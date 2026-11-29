import { ref } from 'vue'
import { getBrand } from '@/api/modules/brand'
import type { BrandData } from './types'

/** 品牌价值面板取数：loading / error 与数据一并返回，组件只负责渲染。 */
export function useBrand() {
  const data = ref<BrandData | null>(null)
  const loading = ref(false)
  const error = ref<string | null>(null)

  async function load() {
    loading.value = true
    error.value = null
    try {
      data.value = await getBrand()
    } catch (e) {
      error.value = e instanceof Error ? e.message : '品牌数据加载失败'
    } finally {
      loading.value = false
    }
  }

  void load()

  return { data, loading, error, reload: load }
}
