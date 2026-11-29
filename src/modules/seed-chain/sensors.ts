/**
 * 种苗繁育企业 · 水温 / 水质在线监测数据。
 *
 * 当前无真实传感器接入，按苗种繁育场景构造一批稳定可信的演示读数与近 24 小时走势；
 * 结构按接入真实设备的方式设计：企业 → 监测点位 → 设备 → 当前读数 + 历史采样序列，
 * 后续接入时只需把 `SENSOR_SITES` 换为接口返回值，渲染层无需改动。
 */

export type SensorKey = 'temp' | 'do' | 'ph' | 'nh3';
export type SensorStatus = 'normal' | 'warn';

/** 指标元信息：图表标题、单位、小数位与配色（配色与尾水监测保持一致） */
export interface SensorMetricMeta {
  key: SensorKey;
  label: string;
  unit: string;
  digits: number;
  color: string;
}

/** 单个传感器指标当前读数 */
export interface SensorReading {
  key: SensorKey;
  label: string;
  unit: string;
  value: number;
  /** 适宜区间 [下限, 上限]，用于状态判定 */
  range: [number, number];
  status: SensorStatus;
}

/** 一条历史采样（时间 + 四项指标值） */
export interface SensorSample {
  /** YYYY-MM-DD HH:mm */
  time: string;
  values: Record<SensorKey, number>;
}

/** 一台在线监测设备（可含多路探头） */
export interface SensorDevice {
  deviceId: string;
  name: string;
  /** 安装位置，如「繁育车间 1 号池」 */
  location: string;
  online: boolean;
  /** 最近上报时间 */
  updatedAt: string;
  /** 当前读数 */
  readings: SensorReading[];
  /** 近 24 小时、逐小时采样序列 */
  history: SensorSample[];
}

/** 一家企业的监测点位 */
export interface SeedSensorSite {
  enterpriseId: string;
  siteName: string;
  updatedAt: string;
  devices: SensorDevice[];
}

export const SENSOR_METRICS: SensorMetricMeta[] = [
  { key: 'temp', label: '水温', unit: '℃', digits: 1, color: '#F0A020' },
  { key: 'do', label: '溶解氧', unit: 'mg/L', digits: 2, color: '#0A6ED1' },
  { key: 'ph', label: 'pH', unit: '', digits: 2, color: '#00A399' },
  { key: 'nh3', label: '氨氮', unit: 'mg/L', digits: 2, color: '#8B5CF6' },
];

/** 苗种繁育车间常见区间：水温 24–31℃、溶解氧 ≥4mg/L、pH 6.8–8.5、氨氮 ≤0.5mg/L */
const RANGES: Record<SensorKey, [number, number]> = {
  temp: [24, 31],
  do: [4, 9],
  ph: [6.8, 8.5],
  nh3: [0, 0.5],
};

interface SensorBase {
  enterpriseId: string;
  siteName: string;
  /** 基准值：水温 ℃ / 溶解氧 mg/L / pH / 氨氮 mg/L */
  values: [number, number, number, number];
}

const BASES: SensorBase[] = [
  { enterpriseId: 'XT-ZM-2026-001', siteName: '工厂化育苗车间', values: [27.8, 6.6, 7.62, 0.18] },
  { enterpriseId: 'XT-ZM-2026-002', siteName: '亲本繁育车间', values: [27.2, 6.2, 7.48, 0.22] },
  { enterpriseId: 'XT-ZM-2026-003', siteName: '标准化繁育车间', values: [28.1, 6.9, 7.71, 0.16] },
  { enterpriseId: 'XT-ZM-2026-004', siteName: '温控繁育车间', values: [28.6, 6.4, 7.83, 0.25] },
  { enterpriseId: 'XT-ZM-2026-005', siteName: '智慧繁育车间', values: [27.5, 7.1, 7.56, 0.14] },
  { enterpriseId: 'XT-ZM-2026-006', siteName: '室内工厂化培育箱', values: [26.9, 5.9, 7.35, 0.29] },
  { enterpriseId: 'XT-ZM-2026-007', siteName: '苗种培育车间', values: [27.1, 6.0, 7.42, 0.27] },
  { enterpriseId: 'XT-ZM-2026-008', siteName: '仿生态繁育池', values: [28.3, 6.5, 7.68, 0.21] },
  { enterpriseId: 'XT-ZM-2026-009', siteName: '全人工繁育厂房', values: [28.4, 6.8, 7.74, 0.19] },
  { enterpriseId: 'XT-ZM-2026-010', siteName: '仿生态繁育网箱', values: [27.6, 6.1, 7.52, 0.24] },
  { enterpriseId: 'XT-ZM-2026-011', siteName: '有土仿生态繁育箱', values: [27.3, 6.3, 7.45, 0.26] },
];

/** 近 24 小时逐小时采样：2026-11-21 08:00 → 2026-11-22 08:00，共 25 个点 */
const SAMPLE_COUNT = 24;

function round(value: number, digits: number): number {
  return Number(value.toFixed(digits));
}

/** 按基准值叠加日变化曲线，保证同一企业的走势稳定且落在适宜区间内 */
function buildHistory(base: SensorBase, index: number): SensorSample[] {
  const [temp, dissolved, ph, ammonia] = base.values;
  const offset = index * 0.2;
  return Array.from({ length: SAMPLE_COUNT + 1 }, (_, i) => {
    const hour = (8 + i) % 24;
    const day = 8 + i >= 24 ? '22' : '21';
    const phase = (i / SAMPLE_COUNT) * Math.PI * 2 + offset;
    return {
      time: `2026-11-${day} ${String(hour).padStart(2, '0')}:00`,
      values: {
        temp: round(temp + Math.sin(phase - Math.PI / 2) * 0.8, 1),
        do: round(dissolved - Math.sin(phase - Math.PI / 2) * 0.4, 2),
        ph: round(ph + Math.sin(phase + 1.2) * 0.12, 2),
        nh3: round(ammonia + Math.sin(phase + 2.4) * 0.035, 2),
      },
    };
  });
}

function buildReadings(last: SensorSample): SensorReading[] {
  return SENSOR_METRICS.map(meta => {
    const value = last.values[meta.key];
    const [min, max] = RANGES[meta.key];
    return {
      key: meta.key,
      label: meta.label,
      unit: meta.unit,
      value,
      range: [min, max],
      status: value >= min && value <= max ? 'normal' : 'warn',
    };
  });
}

/** 企业 ID → 监测点位；后续接真实传感器时替换为接口数据即可 */
export const SENSOR_SITES: Record<string, SeedSensorSite> = Object.fromEntries(
  BASES.map((item, index) => {
    const history = buildHistory(item, index);
    const updatedAt = '2026-11-22 08:30';
    return [
      item.enterpriseId,
      {
        enterpriseId: item.enterpriseId,
        siteName: item.siteName,
        updatedAt,
        devices: [
          {
            deviceId: `${item.enterpriseId}-WQ01`,
            name: '水温水质在线监测终端',
            location: item.siteName,
            online: true,
            updatedAt,
            readings: buildReadings(history[history.length - 1]!),
            history,
          },
        ],
      },
    ];
  }),
);

export function getSeedSensorSite(enterpriseId: string): SeedSensorSite | undefined {
  return SENSOR_SITES[enterpriseId];
}
