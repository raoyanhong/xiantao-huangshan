import type { ChainKey } from '@/stores/chain'

export interface ChainSegment {
  k: ChainKey
  c: string
  n: string
  sub: string
}

/** 六环节导航配置：k 与 store / 业务模块一一对应 */
export const SEGMENTS: ChainSegment[] = [
  { k: 'seed', c: '种', n: '种苗繁育', sub: '种 · 种业源头' },
  { k: 'farm', c: '养', n: '健康养殖', sub: '养 · 养殖基底' },
  { k: 'proc', c: '加', n: '精深加工', sub: '加 · 加工流通' },
  { k: 'sale', c: '销', n: '市场销售', sub: '销 · 销售数据' },
  { k: 'safe', c: '安', n: '质量安全', sub: '安 · 质量监管' },
  { k: 'serv', c: '服', n: '产业服务', sub: '服 · 要素保障' },
]
