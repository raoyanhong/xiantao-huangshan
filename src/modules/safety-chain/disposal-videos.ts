export interface DisposalVideo {
  src: string
  date?: string
}

export async function getDisposalHistoryVideos(signal: AbortSignal): Promise<DisposalVideo[]> {
  const response = await fetch('/uav-history/random', { signal })
  if (!response.ok) throw new Error('无人机历史视频加载失败')
  const result = await response.json()
  if (!Array.isArray(result.videos)) throw new Error('无人机历史视频响应格式异常')
  return result.videos
}
