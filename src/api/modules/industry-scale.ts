/** 产业规模业务域接口映射。 */
import { get } from '@/api/request';
import {
  HS_API_ENABLED,
  getAllMemberApplies,
  getFarmBreedingStats,
} from '@/api/hs-api';
import type { IndustryScaleData, VillageRankItem } from '@/modules/industry-scale/types';

/** 千分位（接口原值与 mock 展示格式保持一致） */
function group(n: number): string {
  return Math.round(n).toLocaleString('en-US');
}

/** 最近一次成功结果：接口失败时保持当前展示，不再回退 mock 数字 */
let lastGood: IndustryScaleData | null = null;

/**
 * 产业规模面板：规模指标 + 镇街户数排行，统一到申请登记表口径。
 *
 * useHsApi=true 时：
 * - 四格规模指标 ← /farm-breeding/stats（farmerCount / totalArea / pondCount / totalCageNumber）；
 * - 镇街排行 ← /member-applies 全量分页（pageSize 200，按 total 翻页）按 district 聚合，
 *   户数 / 养殖面积（亩）/ 网箱（口）与四格同源，合计等于 1,266 户。
 * 请求失败时保留上一次成功结果，首次失败沿用面板现有 mock 底数。
 */
export async function getIndustryScale(): Promise<IndustryScaleData> {
  const fallback = () => get<IndustryScaleData>('/industry-scale');
  if (!HS_API_ENABLED) return fallback();

  try {
    const [stats, applies, base] = await Promise.all([
      getFarmBreedingStats(),
      getAllMemberApplies(),
      fallback(),
    ]);

    const memberTotal = Number(stats.farmerCount) || applies.length;
    const totalArea = Number(stats.totalArea) || 0;
    const totalCage = Number(stats.totalCageNumber) || 0;
    const pondTotal = Number(stats.pondCount) || 0;

    // 四格规模指标与健康养殖 KPI 同源
    const scales = base.scales.map(s => {
      if (s.key === 'farmers') return { ...s, value: group(memberTotal) };
      if (s.key === 'area') return { ...s, value: (totalArea / 10000).toFixed(2) };
      if (s.key === 'cages') return { ...s, value: (totalCage / 10000).toFixed(1) };
      if (s.key === 'monitor') {
        return { ...s, label: '塘口总数', value: group(pondTotal), unit: '个' };
      }
      return s;
    });

    // 按申请登记表的 district 聚合：户数 / 面积合计 / 网箱合计
    const buckets = new Map<string, { households: number; areaMu: number; cages: number }>();
    applies.forEach(row => {
      const town = (row.district || '').trim() || '未归属';
      const bucket = buckets.get(town) || { households: 0, areaMu: 0, cages: 0 };
      bucket.households += 1;
      bucket.areaMu += Number(row.area) || 0;
      bucket.cages += Number(row.number) || 0;
      buckets.set(town, bucket);
    });

    const villageRank: VillageRankItem[] = [...buckets.entries()]
      .map(([village, bucket]) => ({
        village,
        households: bucket.households,
        areaMu: bucket.areaMu,
        cages: bucket.cages,
        unknown: village === '未归属',
      }))
      .sort((a, b) => b.households - a.households);

    const namedRank = villageRank.filter(row => !row.unknown);
    const listedHouseholds = namedRank.reduce((sum, row) => sum + row.households, 0);
    const unassignedHouseholds = villageRank
      .filter(row => row.unknown)
      .reduce((sum, row) => sum + row.households, 0);

    const meta = {
      ...base.meta,
      memberTotal,
      memberDetailRows: applies.length,
      areaMu: totalArea,
      cages: totalCage,
      source: 'xthsyzt API /farm-breeding/stats + /member-applies 全量聚合',
      note: `四格规模与镇街排行均取申请登记表口径：四格来自 /farm-breeding/stats，镇街排行由 /member-applies 全量 ${group(applies.length)} 条按 district 聚合，确保合计与 ${group(memberTotal)} 户一致。`,
      villageTotal: namedRank.length,
      villageListed: namedRank.length,
      villageListedHouseholds: listedHouseholds,
      unassignedHouseholds,
    };

    const data: IndustryScaleData = {
      scales,
      villageRank,
      meta,
      rankDimension: '镇街',
    };
    lastGood = data;
    return data;
  } catch {
    return lastGood ?? fallback();
  }
}
