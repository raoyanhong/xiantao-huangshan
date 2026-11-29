/** 行政预警：本地假数据接口映射。 */
import { get } from '@/api/request';
import type { AdminWarning } from '@/modules/process-chain/warning';

export async function getAdminWarnings(): Promise<AdminWarning[]> {
  const data = await get<{ items: AdminWarning[] }>('/admin-warning');
  return data.items ?? [];
}
