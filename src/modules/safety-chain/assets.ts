import infoOfficer from '@/assets/image/topic/safety/专职信息员.png'
import pondGuarantee from '@/assets/image/topic/safety/包保塘口.png'
import dailyRecord from '@/assets/image/topic/safety/录入信息.png'
import guaranteeRate from '@/assets/image/topic/safety/包保覆盖.png'
import reportIcon from '@/assets/image/topic/safety/运维-检测报告.png'
import failedIcon from '@/assets/image/topic/safety/不合规报告.png'
import rateIcon from '@/assets/image/topic/safety/不合格率.png'

/** 包保体系四项 KPI 图标，顺序与 safety-chain.json 的 package 一致 */
export const SAFETY_KPI_ICONS: string[] = [infoOfficer, pondGuarantee, dailyRecord, guaranteeRate]

/** 年度检测三项图标 */
export const ANNUAL_ICONS: Record<string, string> = {
  report: reportIcon,
  failed: failedIcon,
  rate: rateIcon,
}
