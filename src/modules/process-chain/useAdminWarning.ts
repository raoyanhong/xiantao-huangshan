import { ref } from 'vue'
import { getAdminWarnings } from '@/api/modules/admin-warning'
import type { AdminWarning } from './warning'

/** 「精深加工」行政预警取数：本地假 JSON。 */
export function useAdminWarning() {
  const items = ref<AdminWarning[]>([])
  const error = ref<string | null>(null)

  async function load() {
    error.value = null
    try {
      items.value = await getAdminWarnings()
    } catch (e) {
      error.value = e instanceof Error ? e.message : '行政预警加载失败'
    }
  }

  void load()

  return { items, error, reload: load }
}
