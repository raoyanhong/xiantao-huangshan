/**
 * 水站监测设备水质列表（物联水站）只读客户端。
 *
 * 契约见「水站监测设备水质列表接口」文档：GET /api/v1/iot/water-quality。
 * - 基址取 env.iotWaterQuality.baseUrl（public/config.js 可改），路径固定；
 * - productName 精确匹配，来自配置，不硬编码产品 ID；
 * - 按设备分页，total 是设备数，前端拉全量后按源设备编号展示。
 */
import { env } from '@/config/env';

const TIMEOUT = 8_000;
const PAGE_SIZE = 100;
/** 分页保护：单页 100，最多 20 页（2000 台设备） */
const MAX_PAGES = 20;

export class IotWaterQualityError extends Error {
  readonly status?: number;
  readonly url: string;

  constructor(message: string, url: string, status?: number) {
    super(message);
    this.name = 'IotWaterQualityError';
    this.url = url;
    this.status = status;
  }
}

export interface IotWaterQualityMetricTimes {
  ph: number | null;
  dissolvedOxygen: number | null;
  waterTemperature: number | null;
  ammoniaNitrogen: number | null;
}

/** 接口 items 行：字段与文档一一对应，null 表示该指标无有效上报值 */
export interface IotWaterQualityItem {
  deviceId: string;
  deviceName: string;
  sourceProductId: string;
  productName: string;
  /** 来源设备经纬度，缺失为 null；前端落图只取坐标有效的行 */
  longitude?: number | null;
  latitude?: number | null;
  /** 四点阈值标色：red / green / gray */
  pointColor?: string | null;
  exceededIndicators?: string[] | null;
  ph: number | null;
  dissolvedOxygen: number | null;
  waterTemperature: number | null;
  ammoniaNitrogen: number | null;
  metricTimes: IotWaterQualityMetricTimes;
  sourceTimeMs: number | null;
  reportedAt: string | null;
  hasData: boolean;
  sameSampleTime: boolean;
  industryMajor?: string | null;
  industryMinor?: string | null;
  systemMajor?: string | null;
  systemMinor?: string | null;
}

interface IotWaterQualityPage {
  items: IotWaterQualityItem[];
  total: number;
  page: number;
  size: number;
}

interface IotWaterQualityPageResult extends IotWaterQualityPage {
  /** 业务外层 timestamp，毫秒；面板「更新」时间取此值，不用入库时间 */
  timestamp: number | null;
}

export interface IotWaterQualityResult {
  items: IotWaterQualityItem[];
  timestamp: number | null;
}

interface IotWaterQualityEnvelope<T> {
  code: number;
  message?: string;
  data: T;
  requestId?: string;
  /** 实测返回北京时间 ISO 字符串；兼容毫秒数字 */
  timestamp?: string | number | null;
}

function parseTimestamp(value: string | number | null | undefined): number | null {
  if (typeof value === 'number') {
    return Number.isFinite(value) && value > 0 ? value : null;
  }
  if (typeof value === 'string' && value.trim()) {
    const ms = Date.parse(value);
    return Number.isFinite(ms) && ms > 0 ? ms : null;
  }
  return null;
}

function endpoint(path: string): string {
  const base = env.iotWaterQuality.baseUrl.replace(/\/+$/, '');
  return `${base}${path.startsWith('/') ? path : `/${path}`}`;
}

async function fetchPage(page: number): Promise<IotWaterQualityPageResult> {
  const params = new URLSearchParams();
  params.set('productName', env.iotWaterQuality.productName.trim());
  params.set('page', String(page));
  params.set('size', String(PAGE_SIZE));
  const url = endpoint(`/api/v1/iot/water-quality?${params.toString()}`);
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), TIMEOUT);

  try {
    const response = await fetch(url, {
      method: 'GET',
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });
    if (!response.ok) {
      throw new IotWaterQualityError(`请求失败（HTTP ${response.status}）`, url, response.status);
    }

    const body = (await response.json()) as IotWaterQualityEnvelope<IotWaterQualityPage> | null;
    if (!body) throw new IotWaterQualityError('返回数据为空', url);
    if (body.code !== 0 && body.code !== 200) {
      throw new IotWaterQualityError(body.message || `业务异常（code ${body.code}）`, url, body.code);
    }
    if (!body.data || !Array.isArray(body.data.items)) {
      throw new IotWaterQualityError('返回数据格式不正确', url);
    }
    return { ...body.data, timestamp: parseTimestamp(body.timestamp) };
  } catch (error) {
    if (error instanceof IotWaterQualityError) throw error;
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw new IotWaterQualityError('接口超时', url);
    }
    throw new IotWaterQualityError('网络异常', url);
  } finally {
    window.clearTimeout(timer);
  }
}

/** 拉取水质设备全量：分页按 total（设备数）终止，保留后端稳定排序 */
export async function getIotWaterQualityResult(): Promise<IotWaterQualityResult> {
  const items: IotWaterQualityItem[] = [];
  let total = 0;
  let timestamp: number | null = null;

  for (let page = 1; page <= MAX_PAGES; page += 1) {
    const result = await fetchPage(page);
    total = Math.max(total, Number(result.total) || 0);
    if (page === 1) timestamp = result.timestamp;
    items.push(...result.items);
    if (!result.items.length || items.length >= total) break;
  }

  if (items.length < total) {
    console.warn(`[iot-water-quality] 设备数 ${total}，仅取到 ${items.length}（上限 ${MAX_PAGES * PAGE_SIZE}）`);
  }
  return { items, timestamp };
}

/* ------------------------------------------------------------------ */
/* 点击历史：GET /api/v1/iot/water-quality/history                      */
/* ------------------------------------------------------------------ */

export type WaterQualityMetricKey =
  | 'ph'
  | 'dissolvedOxygen'
  | 'waterTemperature'
  | 'ammoniaNitrogen';

export interface WaterQualityHistoryPoint {
  id: string | number;
  /** 上报毫秒时间 */
  time: number;
  /** 数值或 null；缺测不转成 0 */
  value: number | null;
}

export interface WaterQualityHistorySeries {
  identifier: WaterQualityMetricKey | string;
  name: string;
  points: WaterQualityHistoryPoint[];
}

export interface WaterQualityHistoryItem {
  id: string | number;
  identifier: WaterQualityMetricKey | string;
  sourceTimeMs: number | null;
  reportedAt: string | null;
  value: number | null;
  valueText: string | null;
  valueJson?: unknown;
  dataType?: string | null;
}

export interface WaterQualityHistoryResult {
  device: {
    deviceId: string;
    deviceName: string;
    sourceProductId: string;
    productName: string;
    longitude?: number | null;
    latitude?: number | null;
  };
  items: WaterQualityHistoryItem[];
  series: WaterQualityHistorySeries[];
  total: number;
  page: number;
  size: number;
  hasMore: boolean;
  startTime: number;
  endTime: number;
}

interface WaterQualityHistoryEnvelope extends IotWaterQualityEnvelope<WaterQualityHistoryResult> {}

const HISTORY_PAGE_SIZE = 100;
/** 最多 30 页（3000 条），避免异常 hasMore 造成死循环 */
const HISTORY_MAX_PAGES = 30;
/** 31 天窗口上限，与接口一致 */
const HISTORY_MAX_SPAN = 31 * 24 * 60 * 60 * 1000;

function toNumber(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null;
  const num = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(num) ? num : null;
}

async function fetchHistoryPage(params: URLSearchParams, page: number): Promise<WaterQualityHistoryResult> {
  params.set('page', String(page));
  params.set('size', String(HISTORY_PAGE_SIZE));
  const url = endpoint(`/api/v1/iot/water-quality/history?${params.toString()}`);
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), TIMEOUT);
  try {
    const response = await fetch(url, {
      method: 'GET',
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });
    if (!response.ok) {
      throw new IotWaterQualityError(`请求失败（HTTP ${response.status}）`, url, response.status);
    }
    const body = (await response.json()) as WaterQualityHistoryEnvelope | null;
    if (!body) throw new IotWaterQualityError('返回数据为空', url);
    if (body.code !== 0 && body.code !== 200) {
      throw new IotWaterQualityError(body.message || `业务异常（code ${body.code}）`, url, body.code);
    }
    if (!body.data || !Array.isArray(body.data.items) || !Array.isArray(body.data.series)) {
      throw new IotWaterQualityError('返回数据格式不正确', url);
    }
    return body.data;
  } catch (error) {
    if (error instanceof IotWaterQualityError) throw error;
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw new IotWaterQualityError('接口超时', url);
    }
    throw new IotWaterQualityError('网络异常', url);
  } finally {
    window.clearTimeout(timer);
  }
}

/**
 * 拉取历史全部分页并按 identifier 合并 points。
 * 后端 series 只含当前页，必须在 hasMore=true 时继续翻页；同时间不同 id 的点各自保留。
 */
export async function getIotWaterQualityHistory(
  deviceId: string,
  startMs: number,
  endMs: number,
  identifier?: WaterQualityMetricKey,
): Promise<WaterQualityHistoryResult> {
  if (!deviceId) throw new IotWaterQualityError('缺少设备 deviceId', '');
  if (!Number.isFinite(startMs) || !Number.isFinite(endMs) || startMs >= endMs) {
    throw new IotWaterQualityError('历史查询时间范围无效', '');
  }
  if (endMs - startMs > HISTORY_MAX_SPAN) {
    throw new IotWaterQualityError('历史查询范围最长支持 31 天', '');
  }

  const params = new URLSearchParams();
  params.set('deviceId', deviceId);
  params.set('startTime', String(Math.trunc(startMs)));
  params.set('endTime', String(Math.trunc(endMs)));
  if (identifier) params.set('identifier', identifier);

  const items = new Map<string, WaterQualityHistoryItem>();
  const points = new Map<string, Map<string, WaterQualityHistoryPoint>>();
  const names = new Map<string, string>();
  let device: WaterQualityHistoryResult['device'] = {
    deviceId, deviceName: '', sourceProductId: '', productName: '',
  };
  let total = 0;
  let page = 1;
  let hasMore = true;

  for (; page <= HISTORY_MAX_PAGES && hasMore; page += 1) {
    const data = await fetchHistoryPage(new URLSearchParams(params.toString()), page);
    if (page === 1) device = data.device || device;
    total = Math.max(total, Number(data.total) || 0);
    for (const item of data.items || []) {
      if (item?.id === undefined || item?.id === null) continue;
      items.set(`${item.identifier}:${item.id}`, {
        id: item.id,
        identifier: item.identifier,
        sourceTimeMs: toNumber(item.sourceTimeMs),
        reportedAt: item.reportedAt ?? null,
        value: toNumber(item.value),
        valueText: item.valueText ?? null,
        valueJson: item.valueJson,
        dataType: item.dataType ?? null,
      });
    }
    for (const series of data.series || []) {
      if (!series?.identifier) continue;
      if (series.name) names.set(series.identifier, series.name);
      const bucket = points.get(series.identifier) || new Map<string, WaterQualityHistoryPoint>();
      for (const point of series.points || []) {
        if (point?.id === undefined || point?.id === null) continue;
        const time = toNumber(point.time);
        if (time === null) continue;
        bucket.set(String(point.id), {
          id: point.id,
          time,
          value: toNumber(point.value),
        });
      }
      points.set(series.identifier, bucket);
    }
    hasMore = Boolean(data.hasMore) && (data.items?.length ?? 0) > 0 && items.size < total;
  }

  const series: WaterQualityHistorySeries[] = [...points.entries()].map(([identifier, bucket]) => ({
    identifier,
    name: names.get(identifier) || identifier,
    points: [...bucket.values()].sort((a, b) => a.time - b.time || String(a.id).localeCompare(String(b.id))),
  }));

  return {
    device,
    items: [...items.values()].sort((a, b) =>
      (a.sourceTimeMs ?? 0) - (b.sourceTimeMs ?? 0)
      || String(a.identifier).localeCompare(String(b.identifier))
      || String(a.id).localeCompare(String(b.id))),
    series,
    total,
    page: Math.max(1, page - 1),
    size: HISTORY_PAGE_SIZE,
    hasMore,
    startTime: Math.trunc(startMs),
    endTime: Math.trunc(endMs),
  };
}
