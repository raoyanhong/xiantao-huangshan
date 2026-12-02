/**
 * 尾水村站设备列表（来自 IoT 平台 /user/{username}）。
 * 模块级状态共享：面板标题站数与下拉框使用同一份数据。
 */
import { ref } from 'vue'
import { fetchTailDevices, type TailDevice } from '@/api/iot-tailwater'

const devices = ref<TailDevice[]>([])
const loading = ref(false)
const error = ref('')
let task: Promise<void> | null = null

export function useTailDevices() {
  /** 拉取设备列表；已有数据时静默刷新（平台新增 / 改名后随缓存过期自动同步） */
  function ensureLoaded(): Promise<void> {
    if (task) return task

    loading.value = !devices.value.length
    error.value = ''
    task = fetchTailDevices()
      .then(list => {
        devices.value = list
      })
      .catch((reason: unknown) => {
        // 已有旧列表时保留展示，首次加载失败才提示
        if (!devices.value.length) {
          error.value = reason instanceof Error ? reason.message : '设备列表加载失败'
        }
      })
      .finally(() => {
        loading.value = false
        task = null
      })
    return task
  }

  return { devices, loading, error, ensureLoaded }
}
