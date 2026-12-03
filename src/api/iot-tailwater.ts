/**
 * 尾水监测 IoT 平台客户端（服务器 B）。
 *
 * - 基址取 env.iotTailWater.baseUrl（public/config.js 可改，已含 /XPHapiv2 前缀）；
 * - 该服务已开放 CORS：响应带 Access-Control-Allow-Origin: *，预检放行 token 头，可前端直连；
 * - /login 取 token（有效期 1 天），缓存到 localStorage，过期或 401/403 时自动重新登录；
 * - /user/{username} 需 token，返回账号下全部设备，设备下拉以此为准（不写死）；
 * - /intfa/queryData/{deviceId} 免 token，用于村站最新一条数据与状态探测；
 * - /screen/datas 需 token，按 interval（分钟）分页取历史数据。
 *
 * 数据口径（实测）：
 * - 通道配置因设备而异（旧设备 e1~e5 为溶氧/水温/pH/氨氮/浊度，新设备可能缺通道或换索引），
 *   因此按接口返回的 eName 识别指标，eKey 仅作缺名时的兜底；
 * - e4 的 eNum 被平台误配为 164（溶解氧），所以不能按 eNum 取氨氮；
 * - 故障值表现为 327.67 / 3276.7（32767 按精度缩放），统一按指标有效区间判空；
 * - online=true 不代表数据可用，离线设备的最后一条数据可能已是数天前，统一按数据时间判离线。
 */
import { env } from '@/config/env';

const TIMEOUT = 20_000;
const TOKEN_KEY = 'xiantao.iotTailWater.token';
const PAGE_SIZE = 2000;
const MAX_PAGES = 12;
/** 超过该时长未上报即视为离线（平台默认 1 分钟采集一次） */
const OFFLINE_AFTER_MS = 3 * 60 * 60 * 1000;

export class IotApiError extends Error {
  readonly status?: number;
  readonly url: string;

  constructor(message: string, url: string, status?: number) {
    super(message);
    this.name = 'IotApiError';
    this.url = url;
    this.status = status;
  }
}

/* ------------------------------------------------------------------ */
/* 村站与指标口径                                                      */
/* ------------------------------------------------------------------ */

export type IotDeviceState = 'online' | 'offline' | 'fault' | 'unknown';

export type TailMetricKey =
  | 'dissolvedOxygen'
  | 'waterTemperature'
  | 'ph'
  | 'ammoniaNitrogen'
  | 'turbidity';

export interface TailMetricMeta {
  key: TailMetricKey;
  label: string;
  unit: string;
  color: string;
  digits: number;
  /** 有效值区间，超界视为传感器故障（327.67 / 3276.7 均落在区间外） */
  min: number;
  max: number;
  /** 排放标准下限 / 上限；无对应标准时不设，图表不画虚线 */
  standardMin?: number;
  standardMax?: number;
}

/**
 * 与小程序截图一致的 5 个指标顺序。
 * standardMin / standardMax 供历史折线图画最高 / 最低标准虚线：
 * pH 6~9 沿用 DB42/2330—2024 截图；其余三项取用户给定的落图判色阈值；
 * 浊度无对应标准，不画虚线。
 */
export const TAIL_METRICS: TailMetricMeta[] = [
  { key: 'dissolvedOxygen', label: '溶解氧', unit: 'mg/L', color: '#0A6ED1', digits: 2, min: 0, max: 30, standardMin: 3 },
  { key: 'waterTemperature', label: '水温', unit: '℃', color: '#F0A020', digits: 1, min: -10, max: 60, standardMin: 0, standardMax: 30 },
  { key: 'ph', label: 'pH', unit: '', color: '#00A399', digits: 2, min: 0, max: 14, standardMin: 6, standardMax: 9 },
  { key: 'ammoniaNitrogen', label: '氨氮', unit: 'mg/L', color: '#8B5CF6', digits: 2, min: 0, max: 100, standardMax: 0.5 },
  { key: 'turbidity', label: '浊度', unit: 'NTU', color: '#D93B30', digits: 1, min: 0, max: 3000 },
];

export type TailValues = Record<TailMetricKey, number | null>;

export function emptyTailValues(): TailValues {
  return {
    dissolvedOxygen: null,
    waterTemperature: null,
    ph: null,
    ammoniaNitrogen: null,
    turbidity: null,
  };
}

export interface TailDevice {
  id: number;
  name: string;
  town: string;
}

/** 设备列表缓存时长：平台新增 / 改名后最多 5 分钟生效 */
const DEVICE_CACHE_MS = 5 * 60 * 1000;

/**
 * 从村站名称推导分组（保留原有下拉分组口径）：
 * 「郭河镇红星村」→ 郭河镇；「排湖排北分场1」→ 排湖；其余归「其他」。
 */
export function townOfDevice(name: string): string {
  const matched = /^(.+?镇)/.exec(name.trim());
  if (matched) return matched[1]!;
  if (name.trim().startsWith('排湖')) return '排湖';
  return '其他';
}

/** 通道号兜底映射（接口缺 eName 时使用；正常情况按要素名称识别） */
const KEY_TO_METRIC: Record<string, TailMetricKey> = {
  e1: 'dissolvedOxygen',
  e2: 'waterTemperature',
  e3: 'ph',
  e4: 'ammoniaNitrogen',
  e5: 'turbidity',
};

const METRIC_INDEX = new Map(TAIL_METRICS.map(meta => [meta.key, meta]));

/* ------------------------------------------------------------------ */
/* 接口契约                                                             */
/* ------------------------------------------------------------------ */

interface IotElementItem {
  datetime?: string;
  eValue?: string | number;
  eKey?: string;
  eName?: string;
  eNum?: string | number;
  eUnit?: string;
}

interface QueryDataResponse {
  statusCode?: string;
  message?: string;
  entity?: IotElementItem[];
  deviceId?: number;
  deviceName?: string;
}

interface ScreenDataRow {
  datetime?: string;
  eleLists?: IotElementItem[];
}

interface ScreenDataResponse {
  total?: number;
  list?: ScreenDataRow[];
}

interface LoginResponse {
  token?: string;
  expiration?: number;
  message?: string;
}

interface UserDeviceItem {
  facId?: number;
  facName?: string;
}

interface UserInfoResponse {
  username?: string;
  devices?: UserDeviceItem[];
}

export interface TailLatestReading {
  deviceId: number;
  name: string;
  /** 最新一条数据的更新时间（平台本地时间 yyyy-MM-dd HH:mm:ss） */
  time: string;
  values: TailValues;
  /** 最新回包中声明的通道，包含暂时缺测的指标 */
  metricKeys: TailMetricKey[];
  /** 有效通道数（0 表示全部通道故障） */
  validCount: number;
  state: IotDeviceState;
}

export interface TailHistoryRow {
  time: string;
  values: TailValues;
}

export interface TailHistoryResult {
  /** 按时间升序 */
  rows: TailHistoryRow[];
  /** 整个历史查询期间出现的通道，与分页无关 */
  metricKeys: TailMetricKey[];
  /** 实际查询粒度（分钟） */
  interval: number;
}

/* ------------------------------------------------------------------ */
/* 基础请求                                                             */
/* ------------------------------------------------------------------ */

function endpoint(path: string): string {
  const base = env.iotTailWater.baseUrl.replace(/\/+$/, '');
  return `${base}${path.startsWith('/') ? path : `/${path}`}`;
}

function buildUrl(path: string, query?: Record<string, string | number>): string {
  const url = endpoint(path);
  if (!query) return url;
  const params = new URLSearchParams();
  Object.entries(query).forEach(([key, value]) => params.set(key, String(value)));
  return `${url}?${params.toString()}`;
}

interface RequestOptions {
  method?: 'GET' | 'POST';
  token?: string;
  body?: unknown;
  /** 失败重试次数（仅网络异常 / 超时 / 5xx 重试） */
  retry?: number;
}

async function requestOnce<T>(url: string, options: RequestOptions): Promise<T> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), TIMEOUT);
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (options.token) headers.token = options.token;
  if (options.body !== undefined) headers['Content-Type'] = 'application/json';

  try {
    const response = await fetch(url, {
      method: options.method ?? 'GET',
      headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
      signal: controller.signal,
    });
    if (!response.ok) {
      throw new IotApiError(`接口请求失败（HTTP ${response.status}）`, url, response.status);
    }
    const text = await response.text();
    return (text ? JSON.parse(text) : {}) as T;
  } catch (error) {
    if (error instanceof IotApiError) throw error;
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw new IotApiError('接口超时，请稍后重试', url);
    }
    throw new IotApiError('网络异常，请检查连接后重试', url);
  } finally {
    window.clearTimeout(timer);
  }
}

async function request<T>(url: string, options: RequestOptions = {}): Promise<T> {
  const attempts = Math.max(0, options.retry ?? 0) + 1;
  let lastError: unknown;
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    try {
      return await requestOnce<T>(url, options);
    } catch (error) {
      lastError = error;
      const retryable =
        error instanceof IotApiError &&
        (error.status === undefined || error.status >= 500 || error.status === 429);
      if (!retryable) throw error;
    }
  }
  throw lastError;
}

/* ------------------------------------------------------------------ */
/* token 缓存与自动续期                                                 */
/* ------------------------------------------------------------------ */

interface CachedToken {
  token: string;
  expiresAt: number;
}

function readCachedToken(): string | null {
  try {
    const raw = localStorage.getItem(TOKEN_KEY);
    if (!raw) return null;
    const cached = JSON.parse(raw) as CachedToken;
    if (cached.token && cached.expiresAt > Date.now()) return cached.token;
  } catch {
    // 缓存损坏时按未登录处理
  }
  return null;
}

function saveToken(token: string, expiresIn: number): void {
  // 提前 5 分钟过期，避免临界请求失败
  const ttl = Math.max(60, (Number(expiresIn) || 86_400) - 300) * 1000;
  const cached: CachedToken = { token, expiresAt: Date.now() + ttl };
  try {
    localStorage.setItem(TOKEN_KEY, JSON.stringify(cached));
  } catch {
    // 隐私模式下写缓存失败不影响本次会话
  }
}

let loginTask: Promise<string> | null = null;

function login(): Promise<string> {
  if (loginTask) return loginTask;
  const url = endpoint('/login');
  const task = request<LoginResponse>(url, {
    method: 'POST',
    body: {
      username: env.iotTailWater.username,
      password: env.iotTailWater.password,
    },
    retry: 1,
  }).then(data => {
    if (!data.token) throw new IotApiError(data.message || 'IoT 平台登录失败', url);
    saveToken(data.token, data.expiration ?? 86_400);
    return data.token;
  });
  loginTask = task;
  void task
    .catch(() => undefined)
    .finally(() => {
      if (loginTask === task) loginTask = null;
    });
  return task;
}

async function getToken(force = false): Promise<string> {
  if (!force) {
    const cached = readCachedToken();
    if (cached) return cached;
  } else {
    try {
      localStorage.removeItem(TOKEN_KEY);
    } catch {
      // 忽略
    }
  }
  return login();
}

async function authedGet<T>(path: string, query?: Record<string, string | number>): Promise<T> {
  const url = buildUrl(path, query);
  const token = await getToken();
  try {
    return await request<T>(url, { token, retry: 1 });
  } catch (error) {
    if (error instanceof IotApiError && (error.status === 401 || error.status === 403)) {
      const fresh = await getToken(true);
      return request<T>(url, { token: fresh, retry: 1 });
    }
    throw error;
  }
}

/* ------------------------------------------------------------------ */
/* 数据解析                                                             */
/* ------------------------------------------------------------------ */

function toMetricValue(key: TailMetricKey, raw: unknown): number | null {
  if (raw == null || (typeof raw === 'string' && !raw.trim())) return null;
  const value = typeof raw === 'number' ? raw : Number(raw);
  if (!Number.isFinite(value)) return null;
  const meta = METRIC_INDEX.get(key);
  if (!meta) return null;
  if (value < meta.min || value > meta.max) return null;
  return value;
}

/** 要素名称 → 指标（平台各设备通道配置不同，名称才是稳定口径） */
function metricFromName(name: string | undefined): TailMetricKey | null {
  const text = (name ?? '').trim().toLowerCase();
  if (!text) return null;
  if (text.includes('溶解氧') || text === 'do') return 'dissolvedOxygen';
  if (text.includes('水温')) return 'waterTemperature';
  if (text.includes('ph')) return 'ph';
  if (text.includes('氨氮') || text.includes('ammonia')) return 'ammoniaNitrogen';
  if (text.includes('浊度') || text.includes('turbidity')) return 'turbidity';
  return null;
}

function valuesFromElements(elements: IotElementItem[], metricKeys: Set<TailMetricKey>): TailValues {
  const values = emptyTailValues();
  for (const element of elements) {
    const name = element.eName?.trim();
    const key = name ? metricFromName(name) : KEY_TO_METRIC[element.eKey ?? ''];
    if (!key) continue;
    // 通道存在与读数有效性分开判断，缺测或故障时仍保留已上报的通道。
    metricKeys.add(key);
    values[key] = toMetricValue(key, element.eValue);
  }
  return values;
}

function countValid(values: TailValues): number {
  return TAIL_METRICS.reduce((total, meta) => total + (values[meta.key] == null ? 0 : 1), 0);
}

/* ------------------------------------------------------------------ */
/* 落图判色：只用约定的四项阈值，浊度不参与                              */
/* ------------------------------------------------------------------ */

export type TailPointColor = 'red' | 'green' | 'gray';

/** 超限值按原始数值比较；缺测不当作 0，也不视为达标 */
const TAIL_THRESHOLD_KEYS = ['ph', 'dissolvedOxygen', 'waterTemperature', 'ammoniaNitrogen'] as const;
type TailThresholdKey = (typeof TAIL_THRESHOLD_KEYS)[number];

export const TAIL_POINT_THRESHOLDS: Record<TailThresholdKey, { min?: number; max?: number }> = {
  ph: { min: 6.5, max: 8.5 },
  dissolvedOxygen: { min: 3 },
  waterTemperature: { min: 0, max: 30 },
  ammoniaNitrogen: { max: 0.5 },
};

/** 返回超限指标，顺序固定 ph / 溶氧 / 水温 / 氨氮 */
export function tailExceededIndicators(values: TailValues | null | undefined): TailThresholdKey[] {
  const exceeded: TailThresholdKey[] = [];
  if (!values) return exceeded;
  for (const key of TAIL_THRESHOLD_KEYS) {
    const value = values[key];
    if (value == null) continue;
    const limit = TAIL_POINT_THRESHOLDS[key];
    if (limit.min !== undefined && value < limit.min) exceeded.push(key);
    else if (limit.max !== undefined && value > limit.max) exceeded.push(key);
  }
  return exceeded;
}

/**
 * red：任一已知指标超限（红色优先于缺测）；
 * green：四项都有有效值且全部合格；
 * gray：缺测或无数据，不把缺测当作正常 / 0。
 */
export function tailPointColor(values: TailValues | null | undefined): TailPointColor {
  if (!values) return 'gray';
  if (tailExceededIndicators(values).length) return 'red';
  return TAIL_THRESHOLD_KEYS.every(key => values[key] != null) ? 'green' : 'gray';
}

/** 解析平台本地时间（yyyy-MM-dd HH:mm:ss，无时区后缀，按本地时区处理） */
export function parseIotTime(text: string): number {
  if (!text) return Number.NaN;
  return new Date(text.replace(' ', 'T')).getTime();
}

/** 按最新数据时间与有效通道数判定设备状态 */
export function resolveDeviceState(time: string, validCount: number): IotDeviceState {
  if (!time) return 'unknown';
  const timestamp = parseIotTime(time);
  if (!Number.isFinite(timestamp)) return 'unknown';
  if (Date.now() - timestamp > OFFLINE_AFTER_MS) return 'offline';
  if (validCount === 0) return 'fault';
  return 'online';
}

/* ------------------------------------------------------------------ */
/* 对外接口                                                             */
/* ------------------------------------------------------------------ */

let deviceCache: { at: number; promise: Promise<TailDevice[]> } | null = null;

/**
 * 账号下的设备列表（需 token），作为下拉与地图点位的唯一来源。
 * 平台新增 / 改名后无需改前端：缓存 5 分钟后自动生效。
 */
export function fetchTailDevices(): Promise<TailDevice[]> {
  const now = Date.now();
  if (deviceCache && now - deviceCache.at < DEVICE_CACHE_MS) return deviceCache.promise;

  const promise = authedGet<UserInfoResponse>(
    `/user/${encodeURIComponent(env.iotTailWater.username)}`,
  ).then(data => {
    const seen = new Set<number>();
    const devices: TailDevice[] = [];
    for (const item of data.devices ?? []) {
      const id = Number(item.facId);
      if (!Number.isFinite(id) || seen.has(id)) continue;
      seen.add(id);
      const name = (item.facName ?? '').trim() || `设备 ${id}`;
      devices.push({ id, name, town: townOfDevice(name) });
    }
    return devices;
  }).catch(error => {
    // 失败不缓存，下次调用重新拉取
    if (deviceCache?.promise === promise) deviceCache = null;
    throw error;
  });

  deviceCache = { at: now, promise };
  return promise;
}

/** 最新一条数据（免 token）。retry 默认 1 次；批量探测状态时可传 0 降低服务端压力。 */
export async function fetchDeviceLatest(deviceId: number, retry = 1): Promise<TailLatestReading> {
  const url = endpoint(`/intfa/queryData/${deviceId}`);
  const data = await request<QueryDataResponse>(url, { retry });
  if (data.statusCode && data.statusCode !== '200') {
    throw new IotApiError(data.message || '设备数据获取失败', url);
  }
  const entity = data.entity ?? [];
  const time = entity.find(item => item.datetime)?.datetime ?? '';
  const metricKeys = new Set<TailMetricKey>();
  const values = valuesFromElements(entity, metricKeys);
  const validCount = countValid(values);
  return {
    deviceId,
    name: data.deviceName || String(deviceId),
    time,
    values,
    metricKeys: [...metricKeys],
    validCount,
    state: resolveDeviceState(time, validCount),
  };
}

/** 历史查询粒度：默认 24 小时用 1 分钟；长区间用 5 分钟（7 天约 2 千条），避免服务端超时 */
export function historyIntervalFor(start: Date, end: Date): number {
  const span = end.getTime() - start.getTime();
  if (span <= 26 * 60 * 60 * 1000) return 1;
  return 5;
}

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

/** 平台查询参数时间格式：yyyy-MM-dd HH:mm:ss */
export function formatIotTime(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

/** 历史数据（需 token），自动翻页、去重并按时间升序 */
export async function fetchDeviceHistory(
  deviceId: number,
  start: Date,
  end: Date,
): Promise<TailHistoryResult> {
  const interval = historyIntervalFor(start, end);
  const startTime = formatIotTime(start);
  const endTime = formatIotTime(end);
  const collected = new Map<string, TailHistoryRow>();
  const metricKeys = new Set<TailMetricKey>();
  let total = 0;
  let pageNum = 1;

  for (;;) {
    const data = await authedGet<ScreenDataResponse>('/screen/datas', {
      deviceId,
      startTime,
      endTime,
      pageNum,
      pageSize: PAGE_SIZE,
      interval,
    });
    total = Number(data.total) || 0;
    const list = data.list ?? [];
    for (const item of list) {
      const time = item.datetime ?? '';
      if (!time) continue;
      collected.set(time, { time, values: valuesFromElements(item.eleLists ?? [], metricKeys) });
    }
    if (!list.length || collected.size >= total || pageNum >= MAX_PAGES) break;
    pageNum += 1;
  }

  const rows = [...collected.values()].sort((a, b) => parseIotTime(a.time) - parseIotTime(b.time));
  return { rows, metricKeys: [...metricKeys], interval };
}
