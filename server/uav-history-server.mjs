import { createServer } from 'node:http'
import { createUavHistoryRoute } from './uav-history-route.mjs'

const { UAV_HISTORY_PORT = '5278' } = process.env
const route = createUavHistoryRoute(process.env)

if (!route.configured) {
  throw new Error('请配置 UAV_OPEN_API_ACCOUNT 和 UAV_OPEN_API_PASSWORD')
}

const server = createServer(route.handle)
server.on('close', route.close)
server.listen(Number(UAV_HISTORY_PORT), '127.0.0.1', () => {
  console.log(`无人机历史视频服务监听 127.0.0.1:${UAV_HISTORY_PORT}`)
})
