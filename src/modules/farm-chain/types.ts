/** 六环节「养 · 健康养殖」面板数据契约：底数指标 + 水质 / 尾水 / 气象。 */
import type { KpiItem } from '@/api/types';

/** 养殖底数指标，layerKey 对应地图上可叠加的图层 */
export type FarmLayerKey = 'farmer' | 'area' | 'pond' | 'box';

export interface FarmKpi extends KpiItem {
  layerKey: FarmLayerKey;
}

/** 水质判定阈值（旧版本地快照参考值，仅兼容兜底数据） */
export interface WaterQualityThresholds {
  phMin: number;
  phMax: number;
  dissolvedOxygenMin: number;
  waterTemperatureMin: number;
  waterTemperatureMax: number;
  ammoniaNitrogenMax: number;
}

/** 接口 pointColor：red 任一超限 / green 四项有效且合格 / gray 缺测且无超限 */
export type WaterPointColor = 'red' | 'green' | 'gray';

/** 物联水站四个指标 */
export type WaterMetricKey = 'ph' | 'dissolvedOxygen' | 'waterTemperature' | 'ammoniaNitrogen';

export interface WaterMetricStandard {
  key: WaterMetricKey;
  label: string;
  unit: string;
  digits: number;
  color: string;
  /** 合格下限；undefined 表示不设下限 */
  min?: number;
  /** 合格上限；undefined 表示不设上限 */
  max?: number;
}

/**
 * 四项 IoT 指标的判定阈值，与后端 pointColor 口径一致（2026-11-25 标色文档）。
 * 用户提供的 DB42/2330—2024 图片只列悬浮物 / CODMn / 总氮 / 总磷，不含这四项，
 * 因此图表上下限虚线使用本口径，不把图片阈值套到未测指标上。
 */
export const WATER_METRICS: WaterMetricStandard[] = [
  { key: 'ph', label: 'pH', unit: '', digits: 2, color: '#00A399', min: 6.5, max: 8.5 },
  { key: 'dissolvedOxygen', label: '溶氧', unit: 'mg/L', digits: 2, color: '#0A6ED1', min: 3 },
  { key: 'waterTemperature', label: '水温', unit: '℃', digits: 1, color: '#F0A020', min: 0, max: 30 },
  { key: 'ammoniaNitrogen', label: '氨氮', unit: 'mg/L', digits: 3, color: '#8B5CF6', max: 0.5 },
];

/** 水质监测设备行：编号为源设备 deviceName，四项均为该设备最新上报值 */
export interface WaterQualityDevice {
  /** 行 key：接口本地设备 UUID deviceId */
  key: string;
  /** 列表编号：源设备名称 deviceName，保留前导 0 */
  id: string;
  ph: number | null;
  dissolvedOxygen: number | null;
  waterTemperature: number | null;
  ammoniaNitrogen: number | null;
  /** 最近有效上报时间，接口 reportedAt 格式化；无数据为空串 */
  sampledAt: string;
  /** 最近有效上报毫秒时间，无数据为 null */
  sourceTimeMs: number | null;
  /** 至少一项有有效数值 */
  hasData: boolean;
  /** 四项均有值且上报时间一致；缺项或异步更新为 false */
  sameSampleTime: boolean;
  /** 接口标色，决定地图「尾」字图标颜色 */
  pointColor: WaterPointColor;
  /** 超限指标标识，顺序固定 ph / dissolvedOxygen / waterTemperature / ammoniaNitrogen */
  exceededIndicators: WaterMetricKey[];
  /** 设备来源经纬度；坐标无效为 null，不落图 */
  longitude: number | null;
  latitude: number | null;
}

export interface WaterQualityData {
  /** iot = 物联接口数据；mock = 本地兜底数据 */
  source: 'iot' | 'mock';
  /** 数据更新时间：真实模式取接口 timestamp，兜底模式沿用 mock */
  updatedAt: string;
  /** 仅作参考阈值展示；接口不返回达标率，前端不做达标率判定 */
  thresholds: WaterQualityThresholds;
  devices: WaterQualityDevice[];
}

export interface WeatherCurrent {
  /** ISO 本地时间，如 2026-11-13T14:45 */
  time: string;
  temperature: number;
  apparentTemperature: number;
  humidity: number;
  precipitation: number;
  /** WMO 天气代码 */
  weatherCode: number;
  pressure: number;
  windSpeed: number;
  windDirection: number;
}

export interface WeatherDaily {
  /** 日期，如 2026-11-13 */
  date: string;
  weatherCode: number;
  tempMax: number;
  tempMin: number;
  precipitationProbability: number;
  windMax: number;
}

export interface WeatherData {
  /** 观测点名称 */
  location: string;
  latitude: number;
  longitude: number;
  /** 数据来源说明 */
  source: string;
  /** 是否为实时数据；false 表示接口不可用、无气象数值 */
  live: boolean;
  /** 无实时数据时为 null，不展示任何写死数值 */
  current: WeatherCurrent | null;
  daily: WeatherDaily[];
}

export interface FarmChainData {
  kpis: FarmKpi[];
  waterQuality: WaterQualityData;
  weather: WeatherData;
}

/* ------------------------------------------------------------------
 * 地图档案相关的轻量记录：字段与 public/data/*.geojson、地图点位一一对应。
 * 项目已有的真实数据优先；仅无对应数据时才使用原型演示值（source 标注）。
 * ------------------------------------------------------------------ */

/** 塘口面的外环及内环 */
export type PondPolygon = [outer: number[][], ...holes: number[][][]];

/** 养殖户名下塘口：字段取自 /pond-locations（hs_pond_location）真实返回 */
export interface FarmerPondRef {
  id: string;
  /** 塘口编号：number，接口当前全为 null，展示时用序号兜底 */
  no: string;
  /** 位置名称：orientation */
  location?: string;
  /** 所属乡镇：district */
  district?: string;
  /** 塘口经纬度（地图实体坐标优先，接口经纬度兜底） */
  lon?: number;
  lat?: number;
  /** 塘口面：每个面保留外环和内环 */
  polygons?: PondPolygon[];
  /** 更新时间：updateTime，缺失时取 createTime */
  updatedAt?: string;
}

/** 养殖户户档：点位沿用 xiantao-poi.geojson，户档字段为原型演示值 */
export interface FarmerRecord {
  id: string;
  name: string;
  town: string;
  addr: string;
  type: string;
  pond: number;
  area: number;
  cage: number;
  sale: number;
  tel: string;
  no: string;
  lon: number;
  lat: number;
  /** xthsyzt 会员 id，用于与 el_pond.member_id 关联 */
  memberId?: number;
  /** 养殖户地图接口返回的检测状态 */
  detectionStatus?: string | null;
  /** 名下已上图塘口（无接口关联时为空；undefined 表示非真实数据） */
  ponds?: FarmerPondRef[];
  /** 是否已按 memberId 拉取全量塘口清单 */
  pondsLoaded?: boolean;
  /** 塘口清单加载状态：loading / ready / error；undefined 表示未接入接口（演示数据） */
  pondsState?: 'loading' | 'ready' | 'error';
  /** 塘口清单加载失败原因 */
  pondsError?: string;
  /** 证件照：/members/{id}.certPic 中第一张可用图片 */
  certPhoto?: string;
  /** 现场 / 公司照片：/members/{id}.pics 拆分后的可用地址列表 */
  photos?: string[];
  /** 会员档案更新时间（yyyy-MM-dd，来自接口 updateTime） */
  updatedAt?: string;
  /** 是否已拉取会员详情 */
  profileLoaded?: boolean;
  source?: string;
}

/** 9 片养殖范围：几何与档案均来自原型 FARMS */
export interface FarmRecord {
  id: string;
  name: string;
  type: string;
  town: string;
  addr: string;
  tel: string;
  pond: number;
  area: number;
  cage: number;
  sale: number;
  lon: number;
  lat: number;
  no: string;
  updatedAt: string;
  sales: {
    yearVolume: number;
    yearOrders: number;
    prevVolume: number;
    prevOrders: number;
  };
  /** GeoJSON 外环 [lon, lat][] */
  ring: number[][];
  source?: string;
}

/** 抽样塘口面 */
export interface PondRecord {
  id: string;
  no: string;
  farmId: string;
  owner: string;
  town: string;
  addr: string;
  area: number;
  cage: number;
  ph: number;
  status: string;
  lon: number;
  lat: number;
  ring: number[][];
  polygons?: PondPolygon[];
  /** el_pond.member_id */
  memberId?: number;
  /** 反查到的所属养殖户（会员缺少坐标时为空） */
  ownerFarmer?: FarmerRecord;
  source?: string;
}
