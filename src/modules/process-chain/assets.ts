import kpiCompany from '@/assets/image/process/kpi-company.png'
import kpiCapacity from '@/assets/image/process/kpi-capacity.png'
import kpiOutput from '@/assets/image/process/kpi-output.png'
import kpiCategory from '@/assets/image/process/kpi-category.png'
import prod1 from '@/assets/image/product/prod-1.jpg'
import prod2 from '@/assets/image/product/prod-2.jpg'
import prod3 from '@/assets/image/product/prod-3.jpg'
import prod4 from '@/assets/image/product/prod-4.jpg'
import prod5 from '@/assets/image/product/prod-5.jpg'
import prod6 from '@/assets/image/product/prod-6.jpg'
import prod7 from '@/assets/image/product/prod-7.jpg'
import prod8 from '@/assets/image/product/prod-8.jpg'
import prod9 from '@/assets/image/product/prod-9.jpg'
import prod10 from '@/assets/image/product/prod-10.jpg'

/** 产品图片资源映射：JSON 只存 imageKey */
export const PRODUCT_IMAGES: Record<string, string> = {
  'prod-1': prod1,
  'prod-2': prod2,
  'prod-3': prod3,
  'prod-4': prod4,
  'prod-5': prod5,
  'prod-6': prod6,
  'prod-7': prod7,
  'prod-8': prod8,
  'prod-9': prod9,
  'prod-10': prod10,
}

export function resolveProductImage(imageKey: string): string {
  return PRODUCT_IMAGES[imageKey] ?? ''
}

/** KPI 图标：顺序与 process-chain.json 的 kpis（加工企业 / 产能 / 产值 / 品类）一致。 */
export const PROCESS_KPI_ICONS: string[] = [kpiCompany, kpiCapacity, kpiOutput, kpiCategory]
