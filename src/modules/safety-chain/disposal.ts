import type { DisposalOverview, DisposalRow } from '@/api/modules/detection-disposals'

export const DISPOSAL_STATES = [
  { status: 'pending', label: '待处理', tone: 'red', count: 'pendingCount' },
  { status: 'processing', label: '处理中', tone: 'orange', count: 'processingCount' },
  { status: 'completed', label: '已办结', tone: 'purple', count: 'completedCount' },
] as const satisfies ReadonlyArray<{ status: string; label: string; tone: string; count: keyof DisposalOverview }>

export function disposalCoordinates(row: DisposalRow) {
  if (!String(row.longitude ?? '').trim() || !String(row.latitude ?? '').trim()) return
  const lon = Number(row.longitude)
  const lat = Number(row.latitude)
  if (!Number.isFinite(lon) || !Number.isFinite(lat) || Math.abs(lon) > 180 || Math.abs(lat) > 90) return
  return { lon, lat }
}

export function disposalTime(value?: string | null) {
  return value?.replace('T', ' ').slice(0, 16) || '—'
}
