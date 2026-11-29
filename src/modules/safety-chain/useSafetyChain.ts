import { ref } from 'vue'
import { getSafetyChain } from '@/api/modules/safety-chain'
import { env } from '@/config/env'
import { DISPOSITION_TEXT, detectionTypeOf } from './detection-records'
import type { SafetyChainData, SafetyDetectionRecord } from './types'

/** detection-records 原始明细行（仅保留用到的字段） */
interface RawDetectionRecord {
  date: string
  number: string
  town: string
  item: string
  result: string
  conclusion: string
}

/** 「安」面板取数。 */
export function useSafetyChain() {
  const data = ref<SafetyChainData | null>(null)
  const loading = ref(false)
  const error = ref<string | null>(null)
  /** 塘口普检结果：仅保留不合格明细，检测类型由检测项目归类 */
  const detectionRecords = ref<SafetyDetectionRecord[]>([])

  async function loadDetectionRecords() {
    try {
      const res = await fetch(`${env.baseUrl}mock/detection-records-failed.json`)
      if (!res.ok) return
      const list = (await res.json()) as RawDetectionRecord[]
      detectionRecords.value = list.map(row => ({
        date: row.date,
        number: row.number,
        town: row.town,
        type: detectionTypeOf(row.item),
        result: row.result,
        conclusion: row.conclusion,
        disposition: DISPOSITION_TEXT,
      }))
    } catch {
      // 本地明细不可用时保持空列表，不新增提示
    }
  }

  async function load() {
    loading.value = true
    error.value = null
    try {
      data.value = await getSafetyChain()
    } catch (e) {
      error.value = e instanceof Error ? e.message : '质量安全数据加载失败'
    } finally {
      loading.value = false
    }
  }

  void load()
  void loadDetectionRecords()

  return { data, loading, error, detectionRecords, reload: load }
}
