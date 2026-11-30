/** 六环节「养」业务域接口映射：KPI 只取 /baolian-ponds/stats/overview，失败不切换其它接口。 */
import { HS_API_ENABLED, getBaolianOverview } from '@/api/hs-api';
import { emptyWeather } from '@/api/modules/weather';
import { WATER_METRICS, type FarmChainData, type FarmKpi, type WaterQualityData } from '@/modules/farm-chain/types';

interface KpiValues {
  memberCount: number;
  totalArea: number;
  totalCage: number;
  pondCount: number;
}

/** 四项水质阈值取自共享指标口径 */
function defaultThresholds() {
  const metric = (key: string) => WATER_METRICS.find(item => item.key === key);
  return {
    phMin: metric('ph')?.min ?? 0,
    phMax: metric('ph')?.max ?? 14,
    dissolvedOxygenMin: metric('dissolvedOxygen')?.min ?? 0,
    waterTemperatureMin: metric('waterTemperature')?.min ?? 0,
    waterTemperatureMax: metric('waterTemperature')?.max ?? 40,
    ammoniaNitrogenMax: metric('ammoniaNitrogen')?.max ?? 1,
  };
}

function emptyWaterQuality(): WaterQualityData {
  return {
    source: 'iot',
    updatedAt: '',
    thresholds: defaultThresholds(),
    devices: [],
  };
}

function kpisOf(values: KpiValues | null): FarmKpi[] {
  const text = (value: number | null) => (value === null ? '—' : value.toLocaleString('en-US'));
  return [
    {
      value: text(values?.memberCount ?? null),
      label: '养殖会员',
      unit: '户',
      layerKey: 'farmer',
    },
    {
      value: values ? (values.totalArea / 10000).toFixed(2) : '—',
      label: '养殖面积',
      unit: '万亩',
      layerKey: 'area',
    },
    {
      value: values ? values.pondCount.toLocaleString('en-US') : '—',
      label: '塘口总数',
      unit: '个',
      layerKey: 'pond',
    },
    {
      value: values ? (values.totalCage / 10000).toFixed(1) : '—',
      label: '养殖网箱',
      unit: '万口',
      layerKey: 'box',
    },
  ];
}

/**
 * 健康养殖面板基础数据：
 * - 四项 KPI ← /baolian-ponds/stats/overview（唯一口径，失败直接抛错，不降级到其它统计接口）；
 * - 水质 / 气象由 useFarmChain 并行调用各自接口覆盖，失败只留空壳。
 */
export async function getFarmChain(): Promise<FarmChainData> {
  if (!HS_API_ENABLED) {
    return { kpis: kpisOf(null), waterQuality: emptyWaterQuality(), weather: emptyWeather() };
  }

  try {
    const stats = await getBaolianOverview();
    return {
      kpis: kpisOf({
        memberCount: Number(stats.farmerCount) || 0,
        totalArea: Number(stats.totalArea) || 0,
        totalCage: Number(stats.totalCageCount) || 0,
        pondCount: Number(stats.pondCount) || 0,
      }),
      waterQuality: emptyWaterQuality(),
      weather: emptyWeather(),
    };
  } catch {
    // 唯一口径接口失败时展示「—」，不切换其它统计接口
    return { kpis: kpisOf(null), waterQuality: emptyWaterQuality(), weather: emptyWeather() };
  }
}
