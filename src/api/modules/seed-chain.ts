/** 六环节「种」业务域接口映射。 */
import { get } from '@/api/request';
import type { SeedChainData } from '@/modules/seed-chain/types';
import { applyAuthoritativeCoords, SUBJECT_COORD_FILE } from '@/api/authoritativeCoords';

/** 种苗繁育面板：四项指标、繁育主体名录与专家团队
 *  繁育主体经纬度以测绘 GeoJSON 为准，覆盖接口/ mock 中的示意坐标。 */
export async function getSeedChain(): Promise<SeedChainData> {
  const data = await get<SeedChainData>('/seed-chain');
  data.subjects = await applyAuthoritativeCoords(data.subjects, SUBJECT_COORD_FILE);
  return data;
}
