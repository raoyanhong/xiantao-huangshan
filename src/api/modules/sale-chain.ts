/** 六环节「销」业务域接口映射。 */
import { get } from '@/api/request';
import type { SaleChainData } from '@/modules/sale-chain/types';

/** 市场销售面板：交易统计、市场拓展、EPI、出口与品牌推广 */
export function getSaleChain(): Promise<SaleChainData> {
  return get<SaleChainData>('/sale-chain');
}
