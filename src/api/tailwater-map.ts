/**
 * 尾水监测点位上图：坐标取 public/data/xiantao-tailwater.json，
 * 指标取尾水 IoT 平台每台村站的最新一条数据（免 token 的 /intfa/queryData）。
 *
 * - 设备清单来自平台 /user/{username}，按名称与点位关联；两个平台名称有出入时按归一化名称兜底。
 * - 判色只按用户约定四项阈值，浊度不参与；单项请求失败按缺测处理（gray），不影响其它点位。
 * - 60s 缓存避免地图重绘 / 环节切换反复打设备接口；失败不抛错，返回空数组。
 */
import { env } from '@/config/env';
import {
  emptyTailValues,
  fetchDeviceLatest,
  fetchTailDevices,
  tailExceededIndicators,
  tailPointColor,
  type IotDeviceState,
  type TailDevice,
  type TailLatestReading,
  type TailMetricKey,
  type TailPointColor,
  type TailValues,
} from './iot-tailwater';

export interface TailWaterMapPoint {
  id: string;
  deviceId: number;
  name: string;
  lon: number;
  lat: number;
  pointColor: TailPointColor;
  exceededIndicators: TailMetricKey[];
  values: TailValues;
  time: string;
  state: IotDeviceState;
  /** 是否成功取到最新读数；false 时图标按缺测灰处理 */
  hasReading: boolean;
}

interface TailPointFeature {
  geometry?: { type?: string; coordinates?: unknown };
  properties?: { name?: unknown; lon?: unknown; lat?: unknown };
}

const CACHE_MS = 60_000;

/**
 * 两个数据源的名称差异靠归一化抹平：
 * - 尾水 JSON「通海口镇永长河村」↔ 设备「通海口镇永长河」（去掉结尾“村”）
 * - 尾水 JSON「通海口镇缪家台」↔ 设备「通海口镇繆家台」（繆为异体字）
 */
function normalizeName(name: string): string {
  return name.trim().replace(/繆/g, '缪').replace(/村$/, '');
}

function deviceIdByName(name: string, devices: TailDevice[]): number | null {
  const raw = name.trim();
  const normalized = normalizeName(raw);
  return (
    devices.find(device => device.name.trim() === raw)?.id ??
    devices.find(device => normalizeName(device.name) === normalized)?.id ??
    null
  );
}

let geoCache: Promise<TailPointFeature[]> | null = null;

function loadTailFeatures(): Promise<TailPointFeature[]> {
  if (!geoCache) {
    geoCache = fetch(`${env.baseUrl}data/xiantao-tailwater.json`)
      .then(response => (response.ok ? response.json() : { features: [] }))
      .then((data: { features?: TailPointFeature[] }) => data.features ?? [])
      .catch(() => [] as TailPointFeature[]);
  }
  return geoCache;
}

/** 4 并发拉设备最新值，单台失败只影响该点位 */
async function fetchAllReadings(devices: TailDevice[]): Promise<Map<number, TailLatestReading>> {
  const readings = new Map<number, TailLatestReading>();
  const queue = [...devices];
  const worker = async (): Promise<void> => {
    for (;;) {
      const device = queue.shift();
      if (!device) return;
      try {
        readings.set(device.id, await fetchDeviceLatest(device.id, 0));
      } catch {
        // 接口抖动保留灰点，不臆造数值
      }
    }
  };
  await Promise.all([worker(), worker(), worker(), worker()]);
  return readings;
}

async function buildPoints(): Promise<TailWaterMapPoint[]> {
  const [features, devices] = await Promise.all([
    loadTailFeatures(),
    fetchTailDevices().catch(() => [] as TailDevice[]),
  ]);
  if (!devices.length) return [];
  const readings = await fetchAllReadings(devices);
  const points: TailWaterMapPoint[] = [];

  for (const [index, feature] of features.entries()) {
    const coords = feature.geometry?.coordinates;
    if (feature.geometry?.type !== 'Point' || !Array.isArray(coords) || coords.length < 2) continue;
    const lon = Number(coords[0]);
    const lat = Number(coords[1]);
    if (!Number.isFinite(lon) || !Number.isFinite(lat)) continue;
    if (lon < -180 || lon > 180 || lat < -90 || lat > 90 || (lon === 0 && lat === 0)) continue;

    const name = String(feature.properties?.name ?? '').trim() || `尾水站 ${index + 1}`;
    const deviceId = deviceIdByName(name, devices);
    if (deviceId === null) continue; // 无对应设备的点位不上图，避免无数值的假点

    const reading = readings.get(deviceId);
    const values = reading?.values ?? emptyTailValues();
    points.push({
      id: `tailwater:${deviceId}`,
      deviceId,
      name,
      lon,
      lat,
      pointColor: tailPointColor(values),
      exceededIndicators: tailExceededIndicators(values),
      values,
      time: reading?.time ?? '',
      state: reading?.state ?? 'unknown',
      hasReading: Boolean(reading),
    });
  }
  return points;
}

let cache: { at: number; promise: Promise<TailWaterMapPoint[]> } | null = null;

/** 地图图层取点位；60s 内复用，失败返回空数组但不阻断其它图层 */
export function getTailWaterMapPoints(): Promise<TailWaterMapPoint[]> {
  const now = Date.now();
  if (cache && now - cache.at < CACHE_MS) return cache.promise;
  const promise = buildPoints().catch(() => [] as TailWaterMapPoint[]);
  cache = { at: now, promise };
  return promise;
}

/** 供详情页 / 调试主动刷新（等待 60s 缓存过期太慢时使用） */
export function clearTailWaterMapCache(): void {
  cache = null;
}
