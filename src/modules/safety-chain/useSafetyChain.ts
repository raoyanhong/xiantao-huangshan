import { reactive, ref } from 'vue'
import { getSafetyChain } from '@/api/modules/safety-chain'
import {
  HS_API_ENABLED,
  getDetectionPanelStats,
  getDetectionPanelsStats,
  getMarketQuickCheckPanelStats,
  type DetectionPanelStats,
  type DetectionPanelsResponse,
  type DetectionRangeType,
} from '@/api/hs-api'
import { env } from '@/config/env'
import { DISPOSITION_TEXT, detectionTypeOf } from './detection-records'
import { SAFETY_FIGMA_DATA } from './figmaData'
import type { InspectionOverview, SafetyChainData, SafetyDetectionRecord } from './types'

/** detection-records 原始明细行（仅保留用到的字段） */
interface RawDetectionRecord {
  date: string
  number: string
  town: string
  item: string
  result: string
  conclusion: string
}

export type InspectionKind = InspectionOverview['dialog']

const ANNUAL_RANGE = 'year'

export const INSPECTION_RANGE_OPTIONS = [
  { label: '近一周', value: 'week' },
  { label: '近一季度', value: 'quarter' },
  { label: '近一年', value: 'year' },
] as const satisfies readonly { label: string; value: DetectionRangeType }[]

function formatCount(value: number | null | undefined): string {
  const num = Number(value)
  if (!Number.isFinite(num)) return '0'
  return num.toLocaleString('en-US')
}

function formatRate(value: number | null | undefined): string {
  const num = Number(value)
  if (!Number.isFinite(num)) return '0'
  return num === 0 ? '0' : Number(num.toFixed(2)).toString()
}

function buildAnnualSummary(stats: DetectionPanelsResponse) {
  const panels = [stats.pond, stats.market, stats.marketQuickCheck]
  const reportCount = panels.reduce((sum, panel) => sum + Number(panel?.reportCount), 0)
  const failCount = panels.reduce((sum, panel) => sum + Number(panel?.failCount), 0)
  if (!Number.isFinite(reportCount) || !Number.isFinite(failCount)) return

  // 不合格率按合计份数计算，保留两位有效数字。
  const rate = reportCount === 0 ? 0 : (failCount / reportCount) * 100
  const values = {
    report: formatCount(reportCount),
    failed: formatCount(failCount),
    rate: rate === 0 ? '0' : rate.toLocaleString('en-US', {
      minimumSignificantDigits: 2,
      maximumSignificantDigits: 2,
    }),
  }
  return SAFETY_FIGMA_DATA.annualSummary.map(item => ({ ...item, value: values[item.icon] }))
}

function mapPanelStatsToOverview(
  stats: DetectionPanelStats,
  dialog: InspectionKind,
  fallback: InspectionOverview,
): InspectionOverview {
  const trend = Array.isArray(stats.trend) ? stats.trend : []
  return {
    title: stats.title || fallback.title,
    stats: [
      { label: '检查报告总数', value: formatCount(stats.reportCount), unit: '份', tone: 'red' },
      { label: '不合规报告', value: formatCount(stats.failCount), unit: '份', tone: 'orange' },
      { label: '不合格率', value: formatRate(stats.failRate), unit: '%', tone: 'purple' },
    ],
    labels: trend.length ? trend.map(pt => pt.label || (pt.date ? pt.date.slice(5) : '')) : [],
    values: trend.length ? trend.map(pt => Number(pt.passCount) || 0) : [],
    compare: trend.length ? trend.map(pt => Number(pt.failCount) || 0) : [],
    dialog,
  }
}

function cloneBaselineInspections(): InspectionOverview[] {
  return SAFETY_FIGMA_DATA.inspections.map(item => ({
    ...item,
    stats: item.stats.map(s => ({ ...s })),
    labels: [...item.labels],
    values: [...item.values],
    compare: item.compare ? [...item.compare] : undefined,
  }))
}

/** 「安」面板取数：含首屏三板块聚合统计 + 单板块时间范围切换（失败自动回退本地基线）。 */
export function useSafetyChain() {
  const data = ref<SafetyChainData | null>(null)
  const loading = ref(false)
  const error = ref<string | null>(null)
  /** 塘口普检结果：本地兜底不合格明细 */
  const detectionRecords = ref<SafetyDetectionRecord[]>([])

  const annualSummary = ref(SAFETY_FIGMA_DATA.annualSummary.map(item => ({
    ...item,
    value: HS_API_ENABLED ? '—' : item.value,
  })))
  let annualLoading = false

  /** 右侧三板块（塘口普检 / 入市批批检 / 市场抽查）实时统计数据 */
  const inspections = ref<InspectionOverview[]>(cloneBaselineInspections())
  const panelRanges = reactive<Record<InspectionKind, DetectionRangeType>>({
    detection: ANNUAL_RANGE,
    batch: ANNUAL_RANGE,
    market: ANNUAL_RANGE,
  })
  const panelLoading = reactive<Record<InspectionKind, boolean>>({
    detection: false,
    batch: false,
    market: false,
  })
  const panelSeq: Record<InspectionKind, number> = {
    detection: 0,
    batch: 0,
    market: 0,
  }

  function replaceInspection(dialog: InspectionKind, next: InspectionOverview) {
    inspections.value = inspections.value.map(item => (item.dialog === dialog ? next : item))
  }

  /** 共用近一年聚合接口，右侧只更新当前仍选中近一年的板块。 */
  async function loadInspectionPanels() {
    if (!HS_API_ENABLED || annualLoading) return
    annualLoading = true
    const base = SAFETY_FIGMA_DATA.inspections.filter(item =>
      panelRanges[item.dialog] === ANNUAL_RANGE && !panelLoading[item.dialog],
    )
    const requests = base.map(item => {
      panelLoading[item.dialog] = true
      return { item, seq: ++panelSeq[item.dialog] }
    })
    try {
      const res = await getDetectionPanelsStats({ rangeType: ANNUAL_RANGE })
      // 左侧年度汇总独立于右侧筛选，即使首屏请求期间切换也要更新。
      const summary = buildAnnualSummary(res)
      if (summary) annualSummary.value = summary
      const statsByKind = { detection: res.pond, batch: res.market, market: res.marketQuickCheck }
      for (const { item, seq } of requests) {
        // 首屏请求迟到时，保留用户更新的卡片。
        if (seq !== panelSeq[item.dialog]) continue
        const stats = statsByKind[item.dialog]
        replaceInspection(item.dialog, stats ? mapPanelStatsToOverview(stats, item.dialog, item) : item)
      }
    } catch {
      // 接口不可用时保留当前展示（Figma 基线），不弹报错
    } finally {
      annualLoading = false
      for (const { item, seq } of requests) {
        if (seq === panelSeq[item.dialog]) panelLoading[item.dialog] = false
      }
    }
  }

  /** 后端按所选范围聚合日、周或月趋势，每次仅刷新对应板块。 */
  async function changePanelRange(dialog: InspectionKind, rangeType: DetectionRangeType) {
    if (!HS_API_ENABLED) return
    const seq = ++panelSeq[dialog]
    panelLoading[dialog] = true
    try {
      let stats: DetectionPanelStats
      if (dialog === 'detection') {
        stats = await getDetectionPanelStats({ checkKind: 'pond', rangeType })
      } else if (dialog === 'batch') {
        stats = await getDetectionPanelStats({ checkKind: 'market', rangeType })
      } else {
        stats = await getMarketQuickCheckPanelStats({ rangeType })
      }
      if (seq !== panelSeq[dialog]) return
      const fallback = SAFETY_FIGMA_DATA.inspections.find(i => i.dialog === dialog)!
      replaceInspection(dialog, mapPanelStatsToOverview(stats, dialog, fallback))
      panelRanges[dialog] = rangeType
    } catch {
      // 单板块切换失败时维持已有数据，不中断展示
    } finally {
      if (seq === panelSeq[dialog]) panelLoading[dialog] = false
    }
  }

  async function loadDetectionRecords() {
    try {
      const res = await fetch(`${env.baseUrl}mock/detection-records-failed.json`)
      if (!res.ok) return
      const list = (await res.json()) as RawDetectionRecord[]
      detectionRecords.value = list.map(row => ({
        date: row.date,
        number: row.number,
        town: row.town,
        type: detectionTypeOf(row.item),
        result: row.result,
        conclusion: row.conclusion,
        disposition: DISPOSITION_TEXT,
      }))
    } catch {
      // 本地明细不可用时保持空列表，不新增提示
    }
  }

  async function load() {
    loading.value = true
    error.value = null
    try {
      data.value = await getSafetyChain()
    } catch (e) {
      error.value = e instanceof Error ? e.message : '质量安全数据加载失败'
    } finally {
      loading.value = false
    }
  }

  void load()
  void loadDetectionRecords()
  void loadInspectionPanels()

  return {
    data,
    loading,
    error,
    detectionRecords,
    annualSummary,
    inspections,
    panelRanges,
    panelLoading,
    changePanelRange,
    reload: () => {
      void load()
      void loadInspectionPanels()
    },
  }
}
