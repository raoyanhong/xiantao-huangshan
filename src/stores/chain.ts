import { defineStore } from 'pinia';

/** 六环节 key */
export type ChainKey = 'seed' | 'farm' | 'proc' | 'sale' | 'safe' | 'serv';

/** 默认关闭的叠加图层：塘口 */
const DEFAULT_HIDDEN_LAYERS = ['pond'];

export const useChainStore = defineStore('chain', {
  state: () => ({
    /** 当前选中的环节 */
    active: 'seed' as ChainKey,
    /**
     * 被关闭的业务图层（图层弹层勾选状态，地图实体同步隐藏）。
     * 养殖环节的塘口为「叠加层」，按原型默认关闭，统一由图层管理 / 左侧图例开启。
     */
    hiddenLayers: [...DEFAULT_HIDDEN_LAYERS] as string[],
  }),
  actions: {
    setActive(key: ChainKey) {
      this.active = key;
    },
    setLayer(key: string, on: boolean) {
      const i = this.hiddenLayers.indexOf(key);
      if (on && i > -1) this.hiddenLayers.splice(i, 1);
      if (!on && i < 0) this.hiddenLayers.push(key);
    },
    /** 复位：恢复当前环节的初始图层（养殖环节默认只保留底数点 / 面，塘口收起） */
    resetOverlayLayers() {
      this.hiddenLayers = [...DEFAULT_HIDDEN_LAYERS];
    },
  },
});
