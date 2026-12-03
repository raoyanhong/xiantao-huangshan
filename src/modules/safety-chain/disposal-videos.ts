import { createUavOpenApi, TEAMS_PATH } from '@/api/uav-open-api'
import { env } from '@/config/env'

export interface DisposalVideo {
  src: string
  date?: string
}

interface CloudVideo {
  videoId?: number
  videoUrl?: string
  startTime?: number
  datestr?: string
}

interface CloudVideoPage {
  records: CloudVideo[]
  total: number
  size: number
}

interface MediaCheck {
  playable: boolean
  expiresAt: number
}

const VIDEO_PATH = '/openapi/data/v1/getVideoByTeamCode'
const PAGE_SIZE = 100
const CATALOG_TTL = 5 * 60 * 1000
const PROBE_BATCH_SIZE = 12
const PROBE_LIMIT = 200
const PROBE_BUDGET = 10_000

let request: ReturnType<typeof createUavOpenApi> | undefined
let catalog: { entries: DisposalVideo[]; expiresAt: number } | undefined
let refresh: Promise<DisposalVideo[]> | undefined
const checked = new Map<string, MediaCheck | Promise<MediaCheck>>()

function getRequest() {
  const config = env.video.uavHistory
  if (!config.baseUrl || !config.account || !config.password || !config.clientId) {
    throw new Error('青鸟云历史视频配置不完整')
  }
  return request ??= createUavOpenApi(config)
}

function recordingDate(record: CloudVideo) {
  if (typeof record.startTime === 'number' && record.startTime > 0) {
    const time = new Date(record.startTime)
    if (Number.isFinite(time.getTime())) return time.toLocaleDateString('sv-SE', { timeZone: 'Asia/Shanghai' })
  }
  if (typeof record.datestr === 'string' && /^\d{8}$/.test(record.datestr)) {
    const { datestr } = record
    return `${datestr.slice(0, 4)}-${datestr.slice(4, 6)}-${datestr.slice(6)}`
  }
}

function playbackUrl(value: unknown) {
  if (typeof value !== 'string') return
  try {
    const url = new URL(value)
    if (url.protocol === 'https:' && !url.username && !url.password) return url.href
  } catch {
    // 忽略缺少可用播放地址的记录。
  }
}

async function loadCatalog() {
  const call = getRequest()
  const teams = await call<{ teamCode: number }[]>(TEAMS_PATH, {})
  if (!Array.isArray(teams)) throw new Error('青鸟云团队列表格式异常')
  const teamCodes = [...new Set(teams.map(team => team?.teamCode).filter(Number.isSafeInteger))]
  const entries: DisposalVideo[] = []
  const ids = new Set<number>()
  const urls = new Set<string>()

  function addRecords(records: CloudVideo[]) {
    for (const record of records) {
      const src = playbackUrl(record?.videoUrl)
      if (!src || urls.has(src) || (record.videoId != null && ids.has(record.videoId))) continue
      if (record.videoId != null) ids.add(record.videoId)
      urls.add(src)
      entries.push({ src, date: recordingDate(record) })
    }
  }

  async function getPage(teamCode: number, pageNum: number) {
    const page = await call<CloudVideoPage>(VIDEO_PATH, { teamCode, pageNum, pageSize: PAGE_SIZE })
    if (!Array.isArray(page?.records) || !Number.isSafeInteger(page.total) || page.total < 0) {
      throw new Error('青鸟云历史视频分页格式异常')
    }
    return page
  }

  for (const teamCode of teamCodes) {
    const first = await getPage(teamCode, 1)
    addRecords(first.records)
    const pageSize = Number.isSafeInteger(first.size) && first.size > 0 ? first.size : PAGE_SIZE
    const lastPage = Math.ceil(first.total / pageSize)
    for (let pageNum = 2; pageNum <= lastPage; pageNum += 3) {
      // 分批查询分页，目录缓存只保留播放地址和录制日期。
      const pages = await Promise.all(Array.from({ length: Math.min(3, lastPage - pageNum + 1) },
        (_, index) => getPage(teamCode, pageNum + index)))
      for (const page of pages) addRecords(page.records)
    }
  }
  for (const url of checked.keys()) if (!urls.has(url)) checked.delete(url)
  return entries
}

function getCatalog() {
  if (catalog && Date.now() < catalog.expiresAt) return catalog.entries
  refresh ??= loadCatalog().then(entries => {
    catalog = { entries, expiresAt: Date.now() + CATALOG_TTL }
    return entries
  }).finally(() => { refresh = undefined })
  return refresh
}

async function checkMedia(src: string): Promise<MediaCheck> {
  try {
    const response = await fetch(src, {
      headers: { Range: 'bytes=0-31' },
      credentials: 'omit',
      redirect: 'error',
      signal: AbortSignal.timeout(2500),
    })
    if (response.body) void response.body.cancel().catch(() => {})
    const playable = response.ok && /^video\//i.test(response.headers.get('Content-Type') ?? '')
    const ttl = response.status === 404 || response.status === 410 ? 10 * 60_000 : playable ? 2 * 60_000 : 30_000
    return { playable, expiresAt: Date.now() + ttl }
  } catch {
    return { playable: false, expiresAt: Date.now() + 30_000 }
  }
}

async function isPlayable(src: string) {
  let result = checked.get(src)
  if (!result || (!(result instanceof Promise) && result.expiresAt <= Date.now())) {
    result = checkMedia(src).then(next => {
      checked.set(src, next)
      return next
    })
    checked.set(src, result)
  }
  return (await result).playable
}

export async function getDisposalHistoryVideos(signal: AbortSignal): Promise<DisposalVideo[]> {
  const entries = await getCatalog()
  const now = Date.now()
  const candidates = entries.filter(({ src }) => {
    const result = checked.get(src)
    return !result || result instanceof Promise || result.playable || result.expiresAt <= now
  })
  const target = 3 + Math.floor(Math.random() * 2)
  const picked: DisposalVideo[] = []
  const deadline = now + PROBE_BUDGET
  let attempted = 0
  // 从全量目录无放回随机抽样，用媒体请求排除失效录像。
  while (candidates.length && picked.length < target && Date.now() < deadline && attempted < PROBE_LIMIT) {
    signal.throwIfAborted()
    const batch: DisposalVideo[] = []
    while (batch.length < PROBE_BATCH_SIZE && candidates.length && attempted < PROBE_LIMIT) {
      const index = Math.floor(Math.random() * candidates.length)
      const video = candidates[index]!
      const last = candidates.pop()!
      if (index < candidates.length) candidates[index] = last
      batch.push(video)
      attempted++
    }
    const usable = await Promise.all(batch.map(({ src }) => isPlayable(src)))
    picked.push(...batch.filter((_, index) => usable[index]))
  }
  signal.throwIfAborted()
  if (picked.length < target) {
    for (const candidate of candidates) {
      const result = checked.get(candidate.src)
      if (result && !(result instanceof Promise) && result.playable && result.expiresAt > Date.now()) {
        picked.push(candidate)
        if (picked.length === target) break
      }
    }
  }
  return picked.slice(0, target)
}
