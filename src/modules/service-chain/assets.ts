import meeting from '@/assets/image/photo/meeting.jpg'
import classPhoto from '@/assets/image/photo/class.jpg'
import assoc from '@/assets/image/photo/assoc.jpg'
import collabBanner from '@/assets/image/topic/service/banner_collab_empower.png'

import policyProvince from '@/assets/image/topic/service/农业出台.png'
import policyCity from '@/assets/image/topic/service/市政府制定鳝.png'
import policyFund from '@/assets/image/topic/service/省市安排资金.png'
import policyProject from '@/assets/image/topic/service/重点项目.png'

/** 「服」照片资源映射：JSON 只存 imageKey */
export const SERVICE_IMAGES: Record<string, string> = {
  'service-collab-banner': collabBanner,
  'service-meeting': meeting,
  'service-class': classPhoto,
  'service-assoc': assoc,
}

export function resolveServiceImage(imageKey: string): string {
  return SERVICE_IMAGES[imageKey] ?? ''
}

/** 政策赋能四项 KPI 图标，顺序与 policyKpis 一致 */
export const SERVICE_POLICY_ICONS: string[] = [policyProvince, policyCity, policyFund, policyProject]
