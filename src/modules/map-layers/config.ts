export interface MapLayerItem {
  k: string
  n: string
  g: string
  seg: string
  src: string
  c: string
  on: boolean
}

/** 全链专题图层：按六环节归组，all 表示通用监管 */
export const MAP_LAYERS: MapLayerItem[] = [
  { k: 'seed', n: '繁育主体', g: '种 · 种苗繁育', seg: 'seed', src: '农业农村局', c: '#3FAE6A', on: true },
  { k: 'subject', n: '养殖户', g: '养 · 健康养殖', seg: 'breed', src: '农业农村局', c: '#0A6ED1', on: true },
  { k: 'pond', n: '塘口', g: '养 · 健康养殖', seg: 'breed', src: '农业农村局', c: '#00A399', on: false },
  { k: 'waterQuality', n: '水质监测点', g: '养 · 健康养殖', seg: 'breed', src: '物联水站', c: '#00A399', on: true },
  { k: 'tailwater', n: '尾水监测点', g: '养 · 健康养殖', seg: 'breed', src: '尾水 IoT', c: '#D93B30', on: true },
  { k: 'factory', n: '加工企业', g: '加 · 精深加工', seg: 'process', src: '市场监管局', c: '#6E62C4', on: true },
]
