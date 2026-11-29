/**
 * 唯一请求出口：读取本地 JSON 快照 public/mock/<path>.json。
 * - 统一 baseURL、超时、错误处理与返回值解包；
 * - 真实后端接口（黄鳝一张图 /apihs/v1）由 src/api/hs-api.ts 独立负责，由 useHsApi 控制。
 */
import { env } from '@/config/env';

/** 统一超时时间（毫秒） */
const TIMEOUT = 10_000;

/** 后端统一响应包体；真实接口返回此结构时自动解包 data */
interface ApiEnvelope<T> {
  code: number;
  message?: string;
  data: T;
}

/** 请求异常：调用方只需捕获 message 即可展示 */
export class RequestError extends Error {
  readonly status?: number;
  readonly url?: string;

  constructor(message: string, status?: number, url?: string) {
    super(message);
    this.name = 'RequestError';
    this.status = status;
    this.url = url;
  }
}

function isEnvelope(value: unknown): value is ApiEnvelope<unknown> {
  return (
    typeof value === 'object' &&
    value !== null &&
    'code' in value &&
    'data' in value
  );
}

function resolveUrl(path: string): string {
  return `${env.baseUrl}mock${path}.json`;
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const url = resolveUrl(path);
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), TIMEOUT);

  try {
    const response = await fetch(url, {
      ...init,
      signal: controller.signal,
      headers: { Accept: 'application/json', ...init?.headers },
    });

    if (!response.ok) {
      throw new RequestError(`请求失败（HTTP ${response.status}）`, response.status, url);
    }

    const body: unknown = await response.json();

    if (isEnvelope(body)) {
      if (body.code !== 0 && body.code !== 200) {
        throw new RequestError(body.message || `业务异常（code ${body.code}）`, body.code, url);
      }
      return body.data as T;
    }

    return body as T;
  } catch (error) {
    if (error instanceof RequestError) throw error;
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw new RequestError('请求超时，请稍后重试', undefined, url);
    }
    throw new RequestError('网络异常，请检查连接后重试', undefined, url);
  } finally {
    window.clearTimeout(timer);
  }
}

export function get<T>(path: string, init?: Omit<RequestInit, 'method'>): Promise<T> {
  return request<T>(path, { ...init, method: 'GET' });
}
