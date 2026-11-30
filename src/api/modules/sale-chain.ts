/** 六环节「销」业务域接口映射。 */
import { get } from '@/api/request';
import { createSaleWarnings, getSaleDay } from '@/modules/sale-chain/priceData';
import type { SaleChainData } from '@/modules/sale-chain/types';

/** 市场销售面板：交易统计、市场拓展、EPI、出口与品牌推广 */
export async function getSaleChain(): Promise<SaleChainData> {
  const data = await get<Omit<SaleChainData, 'warnings'>>('/sale-chain');
  return { ...data, warnings: createSaleWarnings(getSaleDay()) };
}
