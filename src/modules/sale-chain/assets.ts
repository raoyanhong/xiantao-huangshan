import saleVideo from '@/assets/image/photo/video.jpg'
import saleStore from '@/assets/image/photo/store.jpg'
import saleExpo from '@/assets/image/photo/expo.jpg'
import salePromoBanner from '@/assets/image/topic/sale/banner_market_promo.png'

import kpiCoverage from '@/assets/image/topic/sale/销售覆盖.png'
import kpiChannel from '@/assets/image/topic/sale/终端渠道.png'
import kpiVolume from '@/assets/image/topic/sale/上半年销量.png'
import kpiAmount from '@/assets/image/topic/sale/上半年交易额.png'
import icoPurchase from '@/assets/image/topic/sale/当日托底收购.png'
import warnRed from '@/assets/image/topic/sale/预警红色.png'
import warnYellow from '@/assets/image/topic/sale/预警黄色.png'
import warnBlue from '@/assets/image/topic/sale/预警蓝色.png'

/** 「销」照片资源映射：JSON 只存 imageKey */
export const SALE_IMAGES: Record<string, string> = {
  'sale-promo-banner': salePromoBanner,
  'sale-video': saleVideo,
  'sale-store': saleStore,
  'sale-expo': saleExpo,
}

export function resolveSaleImage(imageKey: string): string {
  return SALE_IMAGES[imageKey] ?? ''
}

/** KPI 图标：顺序与 sale-chain 的 kpis 一致 */
export const SALE_KPI_ICONS: string[] = [kpiCoverage, kpiChannel, kpiVolume, kpiAmount]

/** 当日托底收购价图标 */
export const SALE_PURCHASE_ICON = icoPurchase

/** 预警等级图标 */
export const WARNING_ICONS: Record<string, string> = {
  red: warnRed,
  yellow: warnYellow,
  blue: warnBlue,
}
