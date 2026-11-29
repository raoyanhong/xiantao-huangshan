/** 地图「尾」字点位与右侧列表共用同一个详情弹框入口。 */
import { ref } from 'vue';
import type { WaterQualityDevice } from './types';

export const waterQualitySelection = ref<WaterQualityDevice | null>(null);

export function openWaterQualityDetail(device: WaterQualityDevice): void {
  waterQualitySelection.value = device;
}
