/**
 * 塘口普检结果（不合格明细）字段派生规则。
 * 检测项目原值不做改写，仅用于派生展示列「检测类型」；
 * 后续接入真实「检测类型」字段时，只需替换 detectionTypeOf 的实现。
 */

/** 禁用药物关键词：命中任一即归为「违禁药残」 */
export const BANNED_DRUG_KEYWORDS = [
  '孔雀石绿',
  '氯霉素',
  '硝基呋喃',
  '呋喃',
  '己烯雌酚',
  '玉米赤霉醇',
  '克伦特罗',
  '莱克多巴胺',
  '沙丁胺醇',
  '甲硝唑',
  '地西泮',
  '喹乙醇',
  '五氯酚钠',
]

export const DEFAULT_DETECTION_TYPE = '药残检测'
export const BANNED_DETECTION_TYPE = '违禁药残'

/** 由检测项目归类检测类型 */
export function detectionTypeOf(item: string): string {
  return BANNED_DRUG_KEYWORDS.some(keyword => item.includes(keyword))
    ? BANNED_DETECTION_TYPE
    : DEFAULT_DETECTION_TYPE
}

/** 不合格记录统一处置环节文案 */
export const DISPOSITION_TEXT = '上门告知，持续监管，暂不准上市。'
