export interface TownOption {
  /** 乡镇名称，同时作为区域筛选值 */
  n: string
  lon: number
  lat: number
  issues: number
}

/** 乡镇中心点：真实经纬度（EPSG:4490），驱动筛选下拉与聚合定位 */
export const TOWNS: TownOption[] = [
  { n: '张沟镇', lon: 113.2578, lat: 30.2847, issues: 7 },
  { n: '郭河镇', lon: 113.3389, lat: 30.2214, issues: 4 },
  { n: '杨林尾镇', lon: 113.5497, lat: 30.1225, issues: 5 },
  { n: '沔城回族镇', lon: 113.2133, lat: 30.1861, issues: 2 },
  { n: '彭场镇', lon: 113.5436, lat: 30.2761, issues: 3 },
  { n: '西流河镇', lon: 113.6531, lat: 30.4028, issues: 1 },
]
