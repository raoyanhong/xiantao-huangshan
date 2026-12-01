import { disposalAttachmentUrl, type DisposalDetail, type DisposalSource, type DisposalStatusName } from '@/api/modules/detection-disposals'
import { disposalTime } from './disposal'

const SOURCE_LABELS: Record<DisposalSource, string> = {
  pond: '塘口普检',
  market: '入市批批检',
  market_quick_check: '市场抽检',
}

const VISIBLE_NODES: Record<DisposalStatusName, number> = {
  '待处理': 1,
  '处理中': 2,
  '已办结': 3,
}

// 接口暂无包保人字段，同一事件固定使用一个演示姓名。
const DEMO_CONTACTS = ['周明远', '陈立峰', '许文清', '彭建平', '何晓宁']

interface DisposalStep {
  tag: string
  time?: string
  content: string
  contact?: string
  operator?: string | null
  attachments?: string[]
  phase: 'current' | 'done'
}

export function disposalAttachmentLinks(values?: string[] | null): string[] {
  return (values ?? []).map(disposalAttachmentUrl).filter((url): url is string => Boolean(url))
}

function describeAction(source: DisposalSource | undefined, event: DisposalDetail) {
  const party = event.partyName?.trim()

  switch (source) {
    case 'pond': {
      const district = event.district?.trim() || '属地'
      return `${district}包保人员上门向${party || '养殖户'}告知检测结果。涉事塘口在复检合格前不得起塘上市，期间安排无人机或携带执法仪的人员每日核查。`
    }
    case 'market': {
      const report = event.reportNumber?.trim()
      const batch = report ? `检测报告${report}对应的入市批次` : '涉事入市批次'
      return `市场监管局对${batch}下架封存${party ? `，通知${party}暂停销售该批产品` : ''}。复检合格前暂停上市。`
    }
    case 'market_quick_check': {
      const location = event.checkLocation?.trim()
      return `市场监管局通知${party || '涉事经营户'}下架封存不合格产品，跟踪${location || '涉事销售点'}的整改和复检。`
    }
    default:
      return '按事件来源落实管控并持续监管。'
  }
}

export function buildDisposalFlow(event: DisposalDetail): DisposalStep[] {
  const nodes = event.processNodes
  if (nodes?.length) {
    return nodes.map((node, index) => ({
      tag: node.stepName,
      time: node.time ? disposalTime(node.time) : undefined,
      content: node.content || '',
      operator: node.operator,
      attachments: disposalAttachmentLinks(node.images),
      phase: index === nodes.length - 1 && event.disposalStatus !== '已办结' ? 'current' : 'done',
    }))
  }
  const sourceName = event.sourceTypeName || event.eventTitle
  const source = event.sourceType
    ?? (sourceName.includes('塘口普检') ? 'pond'
      : /入市批批?检/.test(sourceName) ? 'market'
      : /市场.*抽[检查]/.test(sourceName) ? 'market_quick_check' : undefined)
  const label = (source && SOURCE_LABELS[source]) || '检测'
  const location = event.checkLocation?.trim() || event.district?.trim()
  const subject = event.detItem?.trim()
  const finding = subject ? `${subject}检测异常` : event.unqualifiedItem?.trim() || '检测结果不合格'

  const visibleCount = VISIBLE_NODES[event.disposalStatus] ?? 1
  const steps = [
    {
      tag: label,
      time: event.eventTime ? disposalTime(event.eventTime) : undefined,
      content: `${location ? `在${location}` : ''}开展${label}时发现${finding}，据此发起处置。`,
    },
    {
      tag: '现场处置',
      content: describeAction(source, event),
      contact: source === 'pond' ? DEMO_CONTACTS[Math.abs(event.id) % DEMO_CONTACTS.length] : undefined,
    },
    { tag: '办结', content: '再次检测合格，准予上市。' },
  ]

  // 每类事件只展示当前状态已经到达的节点。
  return steps.slice(0, visibleCount).map((step, index) => ({
    ...step,
    phase: index === visibleCount - 1 && event.disposalStatus !== '已办结' ? 'current' : 'done',
  }))
}
