export type BasemapMode = 'vector' | 'imagery';

/** 组内保持添加顺序，切换只修改可见性，不重置相机。 */
export function applyBasemapMode(groups: Record<BasemapMode, MapImageryLayer[]>, mode: BasemapMode) {
  for (const name of ['vector', 'imagery'] as const) {
    for (const layer of groups[name]) layer.show = name === mode;
  }
}
