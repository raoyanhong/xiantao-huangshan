import { defineStore } from 'pinia';
import type { AdministrativeDivision } from '@/components/map/administrativeDivisions';

/** 当前选中的乡镇街道区划；null 表示全市 */
export const useRegionStore = defineStore('region', {
  state: () => ({
    selected: null as AdministrativeDivision | null,
  }),
  actions: {
    select(region: AdministrativeDivision | null) {
      this.selected = region;
    },
    clear() {
      this.selected = null;
    },
  },
});
