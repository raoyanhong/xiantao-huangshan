import { hsGet, type PageResult } from '@/api/hs-api'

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
}

export interface DisposalFilters {
  disposalStatus?: DisposalStatusName
  sourceType?: DisposalSource
  district?: string
  keyword?: string
  dateFrom?: string
  dateTo?: string
}

const path = '/detection-disposals'

export function getDisposalOverview() {
  return hsGet<DisposalOverview>(path + '/stats/overview')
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
