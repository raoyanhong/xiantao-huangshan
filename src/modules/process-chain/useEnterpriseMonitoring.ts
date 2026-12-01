import { computed, ref, watch, type Ref } from 'vue'
import { HS_API_ENABLED } from '@/api/hs-api'
import { findEnterpriseCameras } from '@/api/modules/enterprise-events'
import type { HlsCamera } from '@/types/video'
import type { ProcessCompany } from './types'

/** 企业名称 → 摄像头编码 → 直播流；查不到点位时由面板回落到企业视频 */
export function useEnterpriseMonitoring(company: Ref<ProcessCompany | null>) {
  const cameras = ref<HlsCamera[] | null>(null)
  const monitorCameras = computed(() => cameras.value ?? [])

  watch(company, (selected, _, onCleanup) => {
    cameras.value = null
    if (!selected || !HS_API_ENABLED) return

    // 切换企业后丢弃旧请求的结果，避免展示上一家企业的监控点位。
    let current = true
    onCleanup(() => { current = false })

    void findEnterpriseCameras(selected.name).then(rows => {
      if (current) cameras.value = rows
    })
  }, { immediate: true })

  return { monitorCameras }
}
