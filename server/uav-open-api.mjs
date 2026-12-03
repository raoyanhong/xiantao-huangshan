const MAX_AGE = 7 * 24 * 60 * 60 * 1000
const IDLE_TIMEOUT = 6 * 60 * 60 * 1000
const KEEP_ALIVE_INTERVAL = 4 * 60 * 60 * 1000

export const TEAMS_PATH = '/openapi/team/v1/getTeams'

export function createUavOpenApi({ baseUrl, account, password, clientId }) {
  let session
  let loginInFlight

  async function send(path, payload, token) {
    const headers = { 'Content-Type': 'application/json' }
    // 7100 网关实测需要原始 Token，带 Bearer 前缀会返回 401。
    if (token) Object.assign(headers, { Authorization: token, clientId })
    const response = await fetch(new URL(path, baseUrl), {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
      redirect: 'error',
      signal: AbortSignal.timeout(12_000),
    })
    if (response.status === 401) return { code: 401 }
    if (!response.ok) throw new Error('青鸟云接口请求失败')
    return response.json()
  }

  function login() {
    if (!loginInFlight) {
      const startedAt = Date.now()
      loginInFlight = send('/openapi/v1/login', { account, password }).then(result => {
        if (result.code !== 200 || typeof result.data !== 'string' || !result.data.trim()) {
          throw new Error('青鸟云登录失败')
        }
        session = { token: result.data, issuedAt: startedAt, activeAt: startedAt }
        return session
      }).finally(() => { loginInFlight = undefined })
    }
    return loginInFlight
  }

  function getSession() {
    const now = Date.now()
    if (session && now - session.issuedAt < MAX_AGE && now - session.activeAt < IDLE_TIMEOUT) {
      return session
    }
    return login()
  }

  async function authenticated(path, payload, current) {
    const startedAt = Date.now()
    const result = await send(path, payload, current.token)
    if (result.code === 200) current.activeAt = Math.max(current.activeAt, startedAt)
    if (result.code === 401 && session === current) session = undefined
    return result
  }

  async function request(path, payload) {
    let result = await authenticated(path, payload, await getSession())
    // 只作一次重放。旧请求迟到的 401 不会清掉已换发的会话。
    if (result.code === 401) result = await authenticated(path, payload, await getSession())
    if (result.code !== 200) throw new Error('青鸟云业务请求失败')
    return result.data
  }

  const keepAlive = setInterval(() => {
    if (session) void request(TEAMS_PATH, {}).catch(() => console.warn('青鸟云会话保活失败'))
  }, KEEP_ALIVE_INTERVAL)
  keepAlive.unref()

  return { request, close: () => clearInterval(keepAlive) }
}
