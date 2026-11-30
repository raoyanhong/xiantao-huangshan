import { computed, ref, watch, type Ref } from 'vue'
import { HS_API_ENABLED } from '@/api/hs-api'
import { getEnterpriseCameras } from '@/api/modules/enterprise-events'
import { companyCameras, type CompanyCamera } from './company-cameras'
import type { ProcessCompany } from './types'

export function useEnterpriseMonitoring(company: Ref<ProcessCompany | null>) {
  const cameras = ref<CompanyCamera[] | null>(null)
  const localCameras = computed(() => companyCameras(company.value?.id))
  const monitorCameras = computed(() => cameras.value ?? localCameras.value)

  watch(company, (selected, _, onCleanup) => {
    cameras.value = null
    if (!selected || !HS_API_ENABLED) return

    // 切换企业后丢弃旧请求的结果，避免展示上一家企业的监控点位。
    let current = true
    onCleanup(() => { current = false })

    const labels = new Map(localCameras.value.map(camera => [camera.code, camera.name]))
    void getEnterpriseCameras(selected.name).then(rows => {
      if (!current) return
      const mapped = new Map<string, CompanyCamera>()
      for (const row of rows) {
        const code = row.cameraCode?.trim()
        if (!code || row.isDel !== 0 || mapped.has(code)) continue
        mapped.set(code, { code, name: row.remark?.trim() || labels.get(code) || `监控点 ${mapped.size + 1}` })
      }
      cameras.value = [...mapped.values()]
    }).catch(() => { /* 请求失败时沿用工程内已登记的监控点位。 */ })
  }, { immediate: true })

  return { monitorCameras }
}
