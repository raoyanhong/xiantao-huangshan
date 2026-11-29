/** 地图「尾」字水滴点位与右侧尾水页签共用的设备选择入口（nonce 保证重复点击也能触发）。 */
import { ref } from 'vue';

export const tailWaterSelection = ref<{ deviceId: number; nonce: number } | null>(null);

export function openTailWaterDevice(deviceId: number): void {
  tailWaterSelection.value = { deviceId, nonce: Date.now() };
}
