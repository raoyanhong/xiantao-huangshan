import { hsGet, hsPost, type DetectionRangeType, type PageResult } from '@/api/hs-api'
import { env } from '@/config/env'

export type DisposalStatusName = '待处理' | '处理中' | '已办结'
export type DisposalSource = 'pond' | 'market' | 'market_quick_check'

export interface DisposalOverview {
  pendingCount: number
  processingCount: number
  completedCount: number
}

export interface DisposalRow {
  id: number
  eventTitle: string
  disposalStatus: DisposalStatusName
  sourceType?: DisposalSource | null
  sourceTypeName?: string | null
  eventTime?: string | null
  district?: string | null
  longitude?: string | number | null
  latitude?: string | number | null
}

export interface DisposalDetail extends DisposalRow {
  partyName?: string | null
  partyRole?: string | null
  checkLocation?: string | null
  checkUnit?: string | null
  inspector?: string | null
  unqualifiedItem?: string | null
  detItem?: string | null
  reportNumber?: string | null
  reportAttUrl?: string | null
  droneMedia?: unknown
  recorderMedia?: unknown
  disposalProcess?: unknown
  processNodes?: DisposalProcessNode[] | null
  handleImages?: string[] | null
}

export interface DisposalProcessNode {
  stepCode: string
  stepName: string
  status: DisposalStatusName
  time?: string | null
  operator?: string | null
  content?: string | null
  images?: string[] | null
}

export interface DisposalFilters {
  disposalStatus?: DisposalStatusName
  sourceType?: DisposalSource
  district?: string
  keyword?: string
  rangeType?: DetectionRangeType
  dateFrom?: string
  dateTo?: string
}

const path = '/detection-disposals'

export function getDisposalOverview(query: Pick<DisposalFilters, 'rangeType'>) {
  return hsGet<DisposalOverview>(path + '/stats/overview', query)
}

export function getDisposals(query: DisposalFilters & { page: number; pageSize: number }) {
  return hsGet<PageResult<DisposalRow>>(path, { ...query })
}

export function getDisposal(id: number) {
  return hsGet<DisposalDetail>(path + '/' + encodeURIComponent(String(id)))
}

export function getDisposalDistricts() {
  return hsGet<string[]>(path + '/districts')
}

export function getDisposalPoints(query: DisposalFilters) {
  return hsGet<DisposalRow[]>(path + '/map', { ...query })
}

export function getDisposalProcess(id: number) {
  return hsGet<{ nodes?: DisposalProcessNode[] | null; handleImages?: string[] | null }>(`${path}/${id}/process`)
}

export function processDisposal(id: number) {
  return hsPost<DisposalDetail>(`${path}/${id}/process`)
}

export function uploadDisposalAttachments(files: File[]) {
  const form = new FormData()
  for (const file of files) form.append('files', file)
  return hsPost<{ urls?: string[]; url?: string }>(`${path}/upload`, form, 120_000)
}

export function completeDisposal(id: number, handleResult: string, images: string[]) {
  return hsPost<DisposalDetail>(`${path}/${id}/complete`, { handleResult, images })
}

export function disposalAttachmentUrl(value: string) {
  try {
    const base = new URL(env.hsApiBaseUrl, window.location.origin)
    const url = new URL(value, base)
    if (url.protocol === 'https:' || url.protocol === 'http:') return url.href
  } catch {
    // 跳过无法访问的附件地址。
  }
}
