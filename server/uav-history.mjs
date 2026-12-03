import { randomInt } from 'node:crypto'
import { TEAMS_PATH } from './uav-open-api.mjs'

const VIDEO_PATH = '/openapi/data/v1/getVideoByTeamCode'
const PAGE_SIZE = 100
const CATALOG_TTL = 5 * 60 * 1000
const PROBE_BATCH_SIZE = 12
const PROBE_LIMIT = 200
const PROBE_BUDGET = 10_000

function recordingDate(record) {
  if (Number.isFinite(record.startTime) && record.startTime > 0) {
    const time = new Date(record.startTime)
    if (Number.isFinite(time.getTime())) return time.toLocaleDateString('sv-SE', { timeZone: 'Asia/Shanghai' })
  }
  if (typeof record.datestr === 'string' && /^\d{8}$/.test(record.datestr)) {
    const { datestr } = record
    return `${datestr.slice(0, 4)}-${datestr.slice(4, 6)}-${datestr.slice(6)}`
  }
}

function playlistEntry(record, mediaOrigins) {
  if (typeof record?.videoUrl !== 'string') return
  try {
    const url = new URL(record.videoUrl)
    if (url.protocol === 'https:' && mediaOrigins.has(url.origin) && !url.username && !url.password) {
      return { id: record.videoId, src: url.href, date: recordingDate(record) }
    }
  } catch {
    // 接口可能返回缺失或无效的播放地址。
  }
}

async function loadCatalog(request, mediaOrigins) {
  const teams = await request(TEAMS_PATH, {})
  if (!Array.isArray(teams)) throw new Error('青鸟云团队列表格式异常')
  const teamCodes = [...new Set(teams.map(team => team?.teamCode).filter(Number.isSafeInteger))]
  const entries = []
  const recordedIds = new Set()
  const recordedUrls = new Set()

  function addRecords(records) {
    for (const record of records) {
      const entry = playlistEntry(record, mediaOrigins)
      if (!entry || recordedUrls.has(entry.src) || (entry.id != null && recordedIds.has(entry.id))) continue
      if (entry.id != null) recordedIds.add(entry.id)
      recordedUrls.add(entry.src)
      entries.push({ src: entry.src, date: entry.date })
    }
  }

  async function getPage(teamCode, pageNum) {
    const page = await request(VIDEO_PATH, { teamCode, pageNum, pageSize: PAGE_SIZE })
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
      // 录像分页同时携带飞行轨迹，分批查询并且只保留播放器需要的字段。
      const pages = await Promise.all(Array.from({ length: Math.min(3, lastPage - pageNum + 1) },
        (_, index) => getPage(teamCode, pageNum + index)))
      for (const page of pages) addRecords(page.records)
    }
  }
  return entries
}

async function checkMedia(src) {
  try {
    const response = await fetch(src, {
      headers: { Range: 'bytes=0-31' },
      redirect: 'manual',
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

export function createHistorySampler(request, mediaOrigins) {
  let catalog
  let refresh
  const checked = new Map()

  function getCatalog() {
    if (catalog && Date.now() < catalog.expiresAt) return catalog.entries
    refresh ??= loadCatalog(request, mediaOrigins).then(entries => {
      const currentUrls = new Set(entries.map(entry => entry.src))
      for (const url of checked.keys()) if (!currentUrls.has(url)) checked.delete(url)
      catalog = { entries, expiresAt: Date.now() + CATALOG_TTL }
      return entries
    }).finally(() => { refresh = undefined })
    return refresh
  }

  async function isPlayable(src) {
    let result = checked.get(src)
    if (!result || ('expiresAt' in result && result.expiresAt <= Date.now())) {
      result = checkMedia(src).then(next => {
        checked.set(src, next)
        return next
      })
      checked.set(src, result)
    }
    return (await result).playable
  }

  return async function sample() {
    const entries = await getCatalog()
    const now = Date.now()
    const candidates = entries.filter(({ src }) => {
      const result = checked.get(src)
      return result?.playable !== false || result.expiresAt <= now
    })
    const picked = []
    const deadline = Date.now() + PROBE_BUDGET
    let attempted = 0
    // 从全量目录无放回随机取样。失效链接由校验剔除，浏览器只收到可访问的录像。
    while (candidates.length && picked.length < 2 && Date.now() < deadline && attempted < PROBE_LIMIT) {
      const batch = []
      while (batch.length < PROBE_BATCH_SIZE && candidates.length && attempted < PROBE_LIMIT) {
        const index = randomInt(candidates.length)
        batch.push(candidates[index])
        candidates[index] = candidates.at(-1)
        candidates.pop()
        attempted++
      }
      const usable = await Promise.all(batch.map(({ src }) => isPlayable(src)))
      picked.push(...batch.filter((_, index) => usable[index]))
    }
    if (picked.length < 2) {
      // 当次探测达到时限时，可以使用仍在有效期内的既有探测结果。
      for (const candidate of candidates) {
        const result = checked.get(candidate.src)
        if (result?.playable && result.expiresAt > Date.now()) picked.push(candidate)
        if (picked.length === 2) break
      }
    }
    return picked.slice(0, 2)
  }
}
