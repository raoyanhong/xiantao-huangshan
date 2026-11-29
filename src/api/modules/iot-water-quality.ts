/** 物联水站水质接口 → 「养」面板水质监测数据契约。 */
import { getIotWaterQualityResult } from '@/api/iot-water-quality';
import {
  WATER_METRICS,
  type WaterMetricKey,
  type WaterPointColor,
  type WaterQualityData,
  type WaterQualityDevice,
  type WaterQualityThresholds,
} from '@/modules/farm-chain/types';

const rowFormatter = new Intl.DateTimeFormat('zh-CN', {
  timeZone: 'Asia/Shanghai',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
});

const fullFormatter = new Intl.DateTimeFormat('zh-CN', {
  timeZone: 'Asia/Shanghai',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
});

function formatTime(formatter: Intl.DateTimeFormat, ms: number | null): string {
  if (ms == null || !Number.isFinite(ms) || ms <= 0) return '';
  const parts = formatter.formatToParts(new Date(ms));
  const value = (type: string) => parts.find(part => part.type === type)?.value ?? '00';
  return formatter === fullFormatter
    ? `${value('year')}-${value('month')}-${value('day')} ${value('hour')}:${value('minute')}`
    : `${value('month')}-${value('day')} ${value('hour')}:${value('minute')}`;
}

/**
 * 最近上报时间：优先用接口 reportedAt（北京时间 ISO），避免本地时区偏移；
 * 缺 reportedAt 时按 sourceTimeMs 以北京时间格式化。
 */
function sampledAtOf(reportedAt: string | null, sourceTimeMs: number | null): string {
  const match = (reportedAt || '').match(/(\d{2})-(\d{2})T(\d{2}):(\d{2})/);
  if (match) return `${match[1]}-${match[2]} ${match[3]}:${match[4]}`;
  return formatTime(rowFormatter, sourceTimeMs);
}

/** 坐标缺失 / 非法 / (0,0) 的设备照常进列表，但不落图 */
function coordinate(value: number | null | undefined, limit: number): number | null {
  if (value === null || value === undefined || !Number.isFinite(value)) return null;
  if (Math.abs(value) > limit) return null;
  return value === 0 ? null : value;
}

/** 后端 pointColor 优先；旧服务未返回时按同一阈值口径兜底，不以缺测当合格 */
function pointColorOf(item: Awaited<ReturnType<typeof getIotWaterQualityResult>>['items'][number]): {
  pointColor: WaterPointColor;
  exceededIndicators: WaterMetricKey[];
} {
  const validKeys = new Set<string>(WATER_METRICS.map(metric => metric.key));
  const exceeded = (item.exceededIndicators || []).filter(
    (key): key is WaterMetricKey => validKeys.has(key),
  ) as WaterMetricKey[];
  if (exceeded.length) return { pointColor: 'red', exceededIndicators: exceeded };
  if (item.pointColor === 'red' || item.pointColor === 'green' || item.pointColor === 'gray') {
    return { pointColor: item.pointColor, exceededIndicators: [] };
  }
  const values = WATER_METRICS.map(metric => item[metric.key]);
  const known = values.filter((value): value is number => value != null);
  if (!known.length) return { pointColor: 'gray', exceededIndicators: [] };
  const fallbackExceeded = WATER_METRICS.filter(metric => {
    const value = item[metric.key];
    if (value == null) return false;
    return (metric.min !== undefined && value < metric.min) || (metric.max !== undefined && value > metric.max);
  }).map(metric => metric.key);
  if (fallbackExceeded.length) return { pointColor: 'red', exceededIndicators: fallbackExceeded };
  return { pointColor: known.length === WATER_METRICS.length ? 'green' : 'gray', exceededIndicators: [] };
}

/** 接口行 → 面板/地图共用设备行 */
export function mapWaterQualityDevice(
  item: Awaited<ReturnType<typeof getIotWaterQualityResult>>['items'][number],
): WaterQualityDevice {
  const { pointColor, exceededIndicators } = pointColorOf(item);
  return {
    key: item.deviceId || `${item.productName}-${item.deviceName}`,
    id: item.deviceName,
    ph: item.ph ?? null,
    dissolvedOxygen: item.dissolvedOxygen ?? null,
    waterTemperature: item.waterTemperature ?? null,
    ammoniaNitrogen: item.ammoniaNitrogen ?? null,
    sampledAt: sampledAtOf(item.reportedAt, item.sourceTimeMs),
    sourceTimeMs: item.sourceTimeMs ?? null,
    hasData: Boolean(item.hasData),
    sameSampleTime: Boolean(item.sameSampleTime),
    pointColor,
    exceededIndicators,
    longitude: coordinate(item.longitude, 180),
    latitude: coordinate(item.latitude, 90),
  };
}

/** 面板与地图共用一次请求，60 秒内不重复拉取 */
const SHARED_TTL = 60_000;
let shared: { at: number; promise: ReturnType<typeof getIotWaterQualityResult> } | null = null;

function getSharedWaterQualityResult(): ReturnType<typeof getIotWaterQualityResult> {
  if (shared && Date.now() - shared.at < SHARED_TTL) return shared.promise;
  const promise = getIotWaterQualityResult().catch(error => {
    if (shared?.promise === promise) shared = null;
    throw error;
  });
  shared = { at: Date.now(), promise };
  return promise;
}

/** 地图落图用：只取坐标有效的设备，颜色由 pointColor 决定 */
export async function getWaterQualityMapDevices(): Promise<WaterQualityDevice[]> {
  const result = await getSharedWaterQualityResult();
  return result.items
    .map(mapWaterQualityDevice)
    .filter(device => device.longitude !== null && device.latitude !== null);
}

/** 拉取并映射水质设备列表；阈值沿用面板既有配置，仅作参考展示 */
export async function getIotWaterQualityData(
  thresholds: WaterQualityThresholds,
): Promise<WaterQualityData> {
  const result = await getSharedWaterQualityResult();
  return {
    source: 'iot',
    updatedAt: formatTime(fullFormatter, result.timestamp),
    thresholds,
    devices: result.items.map(mapWaterQualityDevice),
  };
}
