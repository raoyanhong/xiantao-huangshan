import { createHistorySampler } from './uav-history.mjs'
import { createUavOpenApi } from './uav-open-api.mjs'

export function createUavHistoryRoute(env) {
  const {
    UAV_OPEN_API_BASE = 'https://www.threebluebird.com:7100',
    UAV_OPEN_API_CLIENT_ID = 'e5cd7e4891bf95d1d19206ce24a7b32e',
    UAV_OPEN_API_ACCOUNT,
    UAV_OPEN_API_PASSWORD,
    UAV_HISTORY_MEDIA_ORIGINS = 'https://www.threebluebird.com:6080,https://www.threebluebird.com:9900',
  } = env

  // 本地和生产复用同一条服务端路由及 Token 生命周期。
  const api = UAV_OPEN_API_ACCOUNT && UAV_OPEN_API_PASSWORD
    ? createUavOpenApi({
      baseUrl: UAV_OPEN_API_BASE,
      account: UAV_OPEN_API_ACCOUNT,
      password: UAV_OPEN_API_PASSWORD,
      clientId: UAV_OPEN_API_CLIENT_ID,
    })
    : undefined
  const origins = new Set(UAV_HISTORY_MEDIA_ORIGINS.split(',').map(value => new URL(value.trim()).origin))
  const sample = api && createHistorySampler(api.request, origins)

  async function handle(req, res) {
    res.setHeader('Content-Type', 'application/json; charset=utf-8')
    res.setHeader('Cache-Control', 'no-store')
    if (req.url !== '/uav-history/random') {
      res.writeHead(404).end(JSON.stringify({ message: '接口不存在' }))
      return
    }
    if (req.method !== 'GET') {
      res.writeHead(405, { Allow: 'GET' }).end(JSON.stringify({ message: '请求方法不支持' }))
      return
    }
    if (!sample) {
      res.writeHead(503).end(JSON.stringify({ message: '无人机历史视频服务未配置' }))
      return
    }
    try {
      res.end(JSON.stringify({ videos: await sample() }))
    } catch {
      console.warn('青鸟云历史视频读取失败')
      res.writeHead(502).end(JSON.stringify({ message: '无人机历史视频加载失败' }))
    }
  }

  return { handle, configured: Boolean(api), close: () => api?.close() }
}
