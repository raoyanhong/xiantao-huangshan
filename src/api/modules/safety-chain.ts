/** 六环节「安」业务域接口映射。 */
import { get } from '@/api/request';
import type { SafetyChainData } from '@/modules/safety-chain/types';

/** 质量安全面板：检测与合格证、包保体系、检测记录、溯源与环境治理 */
export function getSafetyChain(): Promise<SafetyChainData> {
  return get<SafetyChainData>('/safety-chain');
}
