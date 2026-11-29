/** 六环节「加」业务域接口映射。 */
import { get } from '@/api/request';
import type { ProcessChainData } from '@/modules/process-chain/types';
import { applyAuthoritativeCoords, COMPANY_COORD_FILE } from '@/api/authoritativeCoords';

/** 精深加工面板：加工企业、产品品类与销售区域占比
 *  加工企业经纬度以测绘 GeoJSON 为准，覆盖接口/ mock 中的示意坐标。 */
export async function getProcessChain(): Promise<ProcessChainData> {
  const data = await get<ProcessChainData>('/process-chain');
  data.companies = await applyAuthoritativeCoords(data.companies, COMPANY_COORD_FILE);
  return data;
}
