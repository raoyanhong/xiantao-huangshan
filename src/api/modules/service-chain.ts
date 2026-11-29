/** 六环节「服」业务域接口映射。 */
import { get } from '@/api/request';
import type { ServiceChainData } from '@/modules/service-chain/types';

/** 产业服务面板：政策、金融、保险、技术与协会协作 */
export function getServiceChain(): Promise<ServiceChainData> {
  return get<ServiceChainData>('/service-chain');
}
