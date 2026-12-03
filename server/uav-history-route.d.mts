import type { IncomingMessage, ServerResponse } from 'node:http'

export function createUavHistoryRoute(env: NodeJS.ProcessEnv): {
  handle(req: IncomingMessage, res: ServerResponse): Promise<void>
  configured: boolean
  close(): void
}
