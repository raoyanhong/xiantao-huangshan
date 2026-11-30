/** 六环节「养」业务域接口映射。 */
import { get } from '@/api/request';
import { HS_API_ENABLED, getFarmBreedingStats, getMemberApplyStatsOverview, getPondLocationStatsOverview } from '@/api/hs-api';
import { emptyWeather } from '@/api/modules/weather';
import type {
  FarmChainData,
  FarmKpi,
  WaterQualityData,
  WaterQualityThresholds,
} from '@/modules/farm-chain/types';

/** 本地快照水质行：旧口径含达标率 / 采样条数，仅用于兜底展示 */
interface MockWaterQualityPond {
  id: string;
  ph: number | null;
  dissolvedOxygen: number | null;
  waterTemperature: number | null;
  ammoniaNitrogen: number | null;
  sampledAt: string;
  samples?: number;
  passRate?: number | null;
}

interface MockFarmChainData extends Omit<FarmChainData, 'waterQuality' | 'weather'> {
  waterQuality: {
    updatedAt: string;
    thresholds: WaterQualityThresholds;
    ponds: MockWaterQualityPond[];
  };
}

/** mock → 设备口径：不做达标率判定，保留原数值与采样时间 */
function normalizeMockWaterQuality(data: MockFarmChainData['waterQuality']): WaterQualityData {
  return {
    source: 'mock',
    updatedAt: data.updatedAt,
    thresholds: data.thresholds,
    devices: (data.ponds || []).map(pond => ({
      key: pond.id,
      id: pond.id,
      ph: pond.ph ?? null,
      dissolvedOxygen: pond.dissolvedOxygen ?? null,
      waterTemperature: pond.waterTemperature ?? null,
      ammoniaNitrogen: pond.ammoniaNitrogen ?? null,
      sampledAt: pond.sampledAt || '',
      sourceTimeMs: null,
      hasData: [pond.ph, pond.dissolvedOxygen, pond.waterTemperature, pond.ammoniaNitrogen].some(
        value => value != null,
      ),
      sameSampleTime: true,
      pointColor: 'gray',
      exceededIndicators: [],
      longitude: null,
      latitude: null,
    })),
  };
}

interface KpiValues {
  memberCount: number;
  totalArea: number;
  totalCage: number;
  pondCount: number;
}

/** 最近一次成功取到的真实底数：后续请求失败时保持该值，不回退 mock 数字 */
let lastKpi: KpiValues | null = null;

/**
 * 健康养殖面板基础数据：四项 KPI 取 /farm-breeding/stats，水质 / 尾水来自本地快照。
 * 气象由 useFarmChain 并行调用实时接口后覆盖本函数的空 weather；不保留写死气象数值。
 * 水站设备水质由 useFarmChain 并行调用物联接口后覆盖本函数的 waterQuality。
 *
 * 口径说明：
 * - 养殖会员 / 养殖面积 / 塘口总数 / 养殖网箱 ← /farm-breeding/stats
 *   （farmerCount / totalArea / pondCount / totalCageNumber），四项同源。
 * - 面积接口单位为亩，面板按「万亩」展示；网箱按「万口」展示。
 * 请求失败时保留上一次成功值（首次失败沿用面板现有 mock 底数），不弹提示。
 */
export async function getFarmChain(): Promise<FarmChainData> {
  const loadBase = async (): Promise<FarmChainData> => {
    const mock = await get<MockFarmChainData>('/farm-chain');
    return {
      ...mock,
      waterQuality: normalizeMockWaterQuality(mock.waterQuality),
      weather: emptyWeather(),
    };
  };
  if (!HS_API_ENABLED) return loadBase();

  const base = await loadBase();

  try {
    // 四项 KPI 按新文档取数：会员数/面积/网箱 ← member-applies 概览，塘口总数 ← pond-locations 概览
    const [applyStats, pondStats] = await Promise.all([
      getMemberApplyStatsOverview(),
      getPondLocationStatsOverview(),
    ]);
    lastKpi = {
      memberCount: Number(applyStats.applyCount) || 0,
      totalArea: Number(applyStats.totalArea) || 0,
      totalCage: Number(applyStats.totalCageNumber) || 0,
      pondCount: Number(pondStats.locationCount) || 0,
    };
  } catch {
    // 新接口失败时回退合一统计，再失败则保持上次成功值
    try {
      const stats = await getFarmBreedingStats();
      lastKpi = {
        memberCount: Number(stats.farmerCount) || 0,
        totalArea: Number(stats.totalArea) || 0,
        totalCage: Number(stats.totalCageNumber) || 0,
        pondCount: Number(stats.pondCount) || 0,
      };
    } catch {
      // 保持当前展示
    }
  }

  const values = lastKpi;
  if (!values) return base;

  const kpis: FarmKpi[] = base.kpis.map(kpi => {
    switch (kpi.layerKey) {
      case 'farmer':
        return { ...kpi, label: '养殖会员', value: values.memberCount.toLocaleString('en-US') };
      case 'area':
        return { ...kpi, value: (values.totalArea / 10000).toFixed(2) };
      case 'box':
        return { ...kpi, value: (values.totalCage / 10000).toFixed(1) };
      case 'pond':
        return { ...kpi, label: '塘口总数', value: values.pondCount.toLocaleString('en-US') };
      default:
        return kpi;
    }
  });

  return { ...base, kpis };
}
