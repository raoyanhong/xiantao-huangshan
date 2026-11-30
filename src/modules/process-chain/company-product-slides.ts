import hotpot from '@/assets/image/process/product-showcase/hotpot.jpg'
import trimmed from '@/assets/image/process/product-showcase/trimmed.jpg'
import preparedEel from '@/assets/image/process/product-showcase/prepared-eel.jpg'
import localProducts from '@/assets/image/process/product-showcase/local.jpg'
import eelRice from '@/assets/image/process/product-showcase/eel-rice.jpg'
import { resolveProductImage } from './assets'

export interface CompanyProductSlide {
  name: string
  image: string
  fit?: 'contain'
  source?: string
}

const localProductSource = 'https://news.hubeidaily.net/pc/c_3729004.html'

/** 真实产品图接入前，按企业编号维护本地图片，并记录网络配图出处。 */
export const COMPANY_PRODUCT_SLIDES: Record<string, CompanyProductSlide[]> = {
  'XT-JG-2026-001': [
    { name: '火锅鳝丝', image: hotpot, source: 'https://www.sohu.com/picture/402917953' },
    { name: '三去鳝鱼', image: trimmed, fit: 'contain', source: 'https://www.cnhnb.com/gongying/8417681/' },
    { name: '鳝加酱', image: resolveProductImage('prod-4'), fit: 'contain' },
  ],
  'XT-JG-2026-002': [
    { name: '鳝鱼预制菜', image: preparedEel, source: 'https://touch.travel.qunar.com/comment/10157473531' },
  ],
  'XT-JG-2026-003': [
    { name: '鳝鱼粉', image: localProducts, fit: 'contain', source: localProductSource },
  ],
  'XT-JG-2026-004': [
    { name: '鳝鱼盖浇饭', image: eelRice, source: 'https://www.douguo.com/cookbook/179865.html' },
  ],
  'XT-JG-2026-005': [
    { name: '仙桃鳝鱼米粉', image: localProducts, fit: 'contain', source: localProductSource },
  ],
}
