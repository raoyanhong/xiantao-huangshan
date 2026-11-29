/** 品牌价值业务域接口映射。 */
import { get } from '@/api/request';
import type { BrandData } from '@/modules/brand/types';

/** 品牌价值面板：品牌价值、荣誉、推广亮点、合作渠道与规格行情 */
export function getBrand(): Promise<BrandData> {
  return get<BrandData>('/brand');
}
