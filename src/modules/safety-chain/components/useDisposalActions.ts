import { ref } from 'vue'
import {
  completeDisposal, processDisposal, uploadDisposalAttachments, type DisposalDetail,
} from '@/api/modules/detection-disposals'
import { HsApiError } from '@/api/hs-api'

export function useDisposalActions(onUpdated: (event: DisposalDetail) => void, onConflict: () => void) {
  const completing = ref(false)
  const busy = ref('')
  const error = ref('')
  let uploaded = new Map<File, string>()

  function reset() {
    completing.value = false
    error.value = ''
    uploaded = new Map()
  }

  function openCompletion() {
    error.value = ''
    completing.value = true
  }

  function handleFailure(failure: unknown, message: string) {
    if (failure instanceof HsApiError && (failure.status === 400 || failure.status === 404 || failure.status === 409)) {
      onConflict()
    }
    error.value = failure instanceof HsApiError && failure.status === undefined
      ? `${message}，${failure.message}，请重试。`
      : `${message}，请核对事件状态后重试。`
  }

  async function start(id: number) {
    if (busy.value) return
    error.value = ''
    busy.value = '处置中…'
    try {
      const updated = await processDisposal(id)
      if (updated.disposalStatus !== '处理中') throw new Error()
      onUpdated(updated)
    } catch (failure) {
      handleFailure(failure, '开始处置失败')
    } finally {
      busy.value = ''
    }
  }

  async function complete(id: number, result: string, files: File[]) {
    if (busy.value) return
    error.value = ''
    const pending = files.filter(file => !uploaded.has(file))
    try {
      if (pending.length) {
        busy.value = '正在上传…'
        const response = await uploadDisposalAttachments(pending)
        const urls = response.urls?.length ? response.urls : response.url ? [response.url] : []
        if (urls.length !== pending.length || urls.some(url => !url)) throw new Error()
        // 办结提交失败后保留已上传地址，重试时只补传新选中的文件。
        pending.forEach((file, index) => uploaded.set(file, urls[index]!))
      }
      busy.value = '正在办结…'
      const images = files.map(file => uploaded.get(file)!)
      const updated = await completeDisposal(id, result, images)
      if (updated.disposalStatus !== '已办结') throw new Error()
      reset()
      onUpdated({ ...updated, handleImages: updated.handleImages?.length ? updated.handleImages : images })
    } catch (failure) {
      if (busy.value === '正在上传…') error.value = '附件上传失败，请检查文件或网络后重试。'
      else handleFailure(failure, '办结提交失败')
    } finally {
      busy.value = ''
    }
  }

  return { completing, busy, error, reset, openCompletion, start, complete }
}
