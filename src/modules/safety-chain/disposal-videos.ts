import { env } from '@/config/env'

export interface DisposalVideo {
  src: string
  poster: string
  date?: string
}

// 已办结事件共用实拍视频，展示日期由每条事件的检测时间生成。
const completedVideoAssets = [
  {
    src: `${env.baseUrl}mock/disposal-completed-1.mp4`,
    poster: `${env.baseUrl}mock/disposal-completed-1.jpg`,
  },
  {
    src: `${env.baseUrl}mock/disposal-completed-2.mp4`,
    poster: `${env.baseUrl}mock/disposal-completed-2.jpg`,
  },
]

export function buildCompletedVideos(eventTime?: string): DisposalVideo[] {
  const day = eventTime?.match(/^\d{4}-\d{2}-\d{2}(?=\s|$)/)?.[0]
  const date = day ? new Date(`${day}T00:00:00Z`) : undefined
  const validDate = date && Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === day
    ? date
    : undefined

  return completedVideoAssets.map(asset => {
    if (!validDate) return asset
    // 按日历日期逐天顺延，避免本地时区或夏令时影响跨月、跨年计算。
    validDate.setUTCDate(validDate.getUTCDate() + 1)
    return { ...asset, date: validDate.toISOString().slice(0, 10) }
  })
}
