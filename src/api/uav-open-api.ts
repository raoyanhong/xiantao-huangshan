const MAX_AGE = 7 * 24 * 60 * 60 * 1000
const IDLE_TIMEOUT = 6 * 60 * 60 * 1000
const KEEP_ALIVE_INTERVAL = 4 * 60 * 60 * 1000

export const TEAMS_PATH = '/openapi/team/v1/getTeams'

interface OpenApiConfig {
  baseUrl: string
  account: string
  password: string
  clientId: string
}

interface Session {
  token: string
  issuedAt: number
  activeAt: number
}

export function createUavOpenApi({ baseUrl, account, password, clientId }: OpenApiConfig) {
  const storageKey = `uav-history-session:${baseUrl}:${account}:${clientId}`
  let session: Session | undefined
  let loginInFlight: Promise<Session> | undefined

  function readSession(): Session | undefined {
    try {
      const raw = localStorage.getItem(storageKey)
      if (raw) {
        const current = JSON.parse(raw)
        if (typeof current?.token === 'string' && Number.isFinite(current.issuedAt) && Number.isFinite(current.activeAt)) {
          return current
        }
      }
    } catch {
      // 浏览器禁用存储时仍可使用当前页面的会话。
    }
    return session
  }

  function saveSession(current: Session) {
    session = current
    try {
      localStorage.setItem(storageKey, JSON.stringify(current))
    } catch {
      // 浏览器禁用存储时保留内存会话。
    }
  }

  async function send<T>(path: string, payload: object, token?: string): Promise<{ code: number; data?: T }> {
    const headers = { 'Content-Type': 'application/json' }
    // 青鸟云 7100 网关实测需要原始 Token。
    if (token) Object.assign(headers, { Authorization: token, clientId })
    const response = await fetch(new URL(path, baseUrl), {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
      credentials: 'omit',
      redirect: 'error',
      signal: AbortSignal.timeout(12_000),
    })
    if (response.status === 401) return { code: 401 }
    if (!response.ok) throw new Error('青鸟云接口请求失败')
    return response.json()
  }

  function getSession(rejectedToken?: string): Session | Promise<Session> {
    const active = () => {
      const current = readSession()
      const now = Date.now()
      if (current && current.token !== rejectedToken
        && now - current.issuedAt < MAX_AGE && now - current.activeAt < IDLE_TIMEOUT) return current
    }
    const current = active()
    if (current) return current
    if (!loginInFlight) {
      const login = async () => {
        const shared = active()
        if (shared) return shared
        const startedAt = Date.now()
        const result = await send<string>('/openapi/v1/login', { account, password })
        if (result.code !== 200 || typeof result.data !== 'string' || !result.data.trim()) {
          throw new Error('青鸟云登录失败')
        }
        const next = { token: result.data, issuedAt: startedAt, activeAt: startedAt }
        saveSession(next)
        return next
      }
      // 同源标签页在锁内复查会话，避免各自登录互相挤掉 Token。
      loginInFlight = (navigator.locks ? navigator.locks.request(storageKey, login) : login())
        .finally(() => { loginInFlight = undefined })
    }
    return loginInFlight
  }

  async function request<T>(path: string, payload: object): Promise<T> {
    let current = await getSession()
    let result = await send<T>(path, payload, current.token)
    if (result.code === 401) {
      current = await getSession(current.token)
      result = await send<T>(path, payload, current.token)
    }
    if (result.code !== 200) throw new Error('青鸟云业务请求失败')
    const shared = readSession()
    if (shared?.token === current.token) saveSession({ ...shared, activeAt: Date.now() })
    return result.data as T
  }

  window.setInterval(() => {
    if (readSession()) void request(TEAMS_PATH, {}).catch(() => console.warn('青鸟云会话保活失败'))
  }, KEEP_ALIVE_INTERVAL)

  return request
}
