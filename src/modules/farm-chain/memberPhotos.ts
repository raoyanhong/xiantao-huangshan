/**
 * 会员照片地址解析（/members 的 certPic / pics）。
 *
 * 地图户档与「养殖会员列表」共用同一份口径：兼容 JSON 数组、逗号/分号分隔，
 * 过滤空值、截断地址与非图片协议，避免两处各自实现导致详情照片不一致。
 */
import { env } from '@/config/env';

/** 接口图片地址规范化：过滤空值、截断地址与非图片协议 */
export function photoUrl(raw: string): string | undefined {
  const value = raw.trim();
  if (!value) return undefined;
  if (/^data:image\//i.test(value)) return value;
  if (/^(https?:)?\/\//i.test(value)) {
    try {
      const url = new URL(value.startsWith('//') ? `http:${value}` : value);
      const host = url.hostname;
      const hostOk = /^\d{1,3}(\.\d{1,3}){3}$/.test(host) || /\.[a-z]{2,}$/i.test(host);
      // 截断地址（如 https://oss.xiantaohuangsh）主机残缺且没有路径，直接丢弃
      if (!hostOk) return undefined;
      if (url.pathname.replace(/\/+$/, '').length < 2) return undefined;
      return url.toString();
    } catch {
      return undefined;
    }
  }
  if (value.startsWith('/')) {
    try {
      return new URL(value, env.hsApiBaseUrl).toString();
    } catch {
      return undefined;
    }
  }
  // 后端可能存相对文件名：仅在看起来是图片文件时按接口基址解析，加载失败由详情面板回退占位
  if (/^[\w./-]+\.(png|jpe?g|webp|gif|bmp)$/i.test(value)) {
    try {
      const base = env.hsApiBaseUrl.endsWith('/') ? env.hsApiBaseUrl : `${env.hsApiBaseUrl}/`;
      return new URL(value.replace(/^\.\//, ''), base).toString();
    } catch {
      return undefined;
    }
  }
  return undefined;
}

/** pics / certPic → 多张可用图片，逐张校验并去重 */
export function memberPhotoList(value?: string | null): string[] {
  const text = (value || '').trim();
  if (!text) return [];
  const out: string[] = [];
  const push = (raw: unknown) => {
    if (typeof raw !== 'string') return;
    const url = photoUrl(raw);
    if (url && !out.includes(url)) out.push(url);
  };
  if (text.startsWith('[') || text.startsWith('{')) {
    try {
      const parsed = JSON.parse(text) as unknown;
      const list = Array.isArray(parsed) ? parsed : [parsed];
      for (const item of list) {
        if (typeof item === 'string') push(item);
        else if (item && typeof item === 'object') {
          const record = item as Record<string, unknown>;
          push(record.url ?? record.path ?? record.src);
        }
      }
      if (out.length) return out;
    } catch {
      // 非 JSON，继续按分隔符解析
    }
  }
  for (const part of text.split(/[,;，；\s]+/)) push(part);
  return out;
}
