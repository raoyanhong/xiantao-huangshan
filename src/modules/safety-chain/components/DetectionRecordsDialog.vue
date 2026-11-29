<template>
  <el-dialog
    v-model="visible"
    class="xt-dialog xt-detail-dialog drd-dialog"
    width="1200px"
    append-to="#stage"
    align-center
    :lock-scroll="false"
    :z-index="90"
    :show-close="false"
    modal-class="xt-mask"
    aria-label="塘口普检结果"
  >
    <template #header>
      <div class="dt-head">
        <span class="dt-dia" />
        <div class="dt-txt">
          <h2>塘口普检结果</h2>
        </div>
        <button class="dt-close" type="button" aria-label="关闭" @click="visible = false">✕</button>
      </div>
    </template>

    <div class="sf-filter-bar">
      <input
        v-model.trim="keyword"
        class="sf-input"
        type="text"
        placeholder="搜索编号 / 委托单位 / 联系人 / 项目 / 塘口"
      />
      <select v-if="!useRemote" v-model="town" class="sf-select" aria-label="所属镇">
        <option value="">全部镇</option>
        <option v-for="t in townOptions" :key="t" :value="t">{{ t }}</option>
      </select>
      <input v-else v-model.trim="town" class="sf-input sf-input-sm" type="text" placeholder="区镇筛选" />
      <select v-if="!useRemote" v-model="type" class="sf-select" aria-label="检测类型">
        <option value="">全部类型</option>
        <option v-for="t in typeOptions" :key="t" :value="t">{{ t }}</option>
      </select>
      <input v-else v-model.trim="type" class="sf-input sf-input-sm" type="text" placeholder="检测项目" />
      <select v-model="conclusion" class="sf-select" aria-label="结论">
        <option value="">全部结论</option>
        <option value="合格">合格</option>
        <option value="不合格">不合格</option>
      </select>
      <input v-model="dateStart" class="sf-date" type="date" aria-label="开始日期" />
      <span class="sf-sep">至</span>
      <input v-model="dateEnd" class="sf-date" type="date" aria-label="结束日期" />
      <button class="sf-reset" type="button" @click="resetFilters">重置</button>
      <span class="sf-stat">共 <b>{{ totalCount }}</b> 条</span>
    </div>

    <div class="dt-table drd-table">
      <div class="dt-scroll">
        <div class="dt-thead drd-cols">
          <span>检测日期</span>
          <span>检测编号</span>
          <span>镇 / 塘口</span>
          <span>检测项目</span>
          <span>检测结果</span>
          <span>结论</span>
          <span>委托单位 / 处置说明</span>
        </div>
        <div v-if="loading" class="sf-empty">正在加载塘口普检记录…</div>
        <div v-else-if="!displayRows.length" class="sf-empty">暂无符合筛选条件的检测记录</div>
        <div
          v-for="(row, index) in displayRows"
          :key="`${row.id ?? row.number}-${index}`"
          class="dt-row drd-cols"
          :class="{ 'is-clickable': row.id != null, 'is-selected': selectedId === row.id && row.id != null }"
          @click="onSelectRow(row)"
        >
          <span class="dt-date">{{ row.date }}</span>
          <span class="no" :title="row.number">{{ row.number }}</span>
          <span class="town" :title="row.town">{{ row.town }}</span>
          <span class="typ" :title="row.type">{{ row.type }}</span>
          <span class="res">{{ row.result }}</span>
          <span class="con" :class="{ bad: row.conclusion === '不合格' }">{{ row.conclusion }}</span>
          <span class="disp" :title="row.disposition">{{ row.disposition }}</span>
        </div>
      </div>
    </div>

    <div v-if="selectedId != null" class="sf-detail-box">
      <div class="sf-detail-head">
        <span>报告详情 · {{ detailReport?.number || `#${selectedId}` }}</span>
        <div class="sf-detail-actions">
          <a
            v-if="detailReport?.attUrl"
            class="sf-detail-link"
            :href="detailReport.attUrl"
            target="_blank"
            rel="noopener noreferrer"
          >查看 PDF 报告</a>
          <button type="button" class="sf-detail-close" @click="selectedId = null">收起</button>
        </div>
      </div>
      <div v-if="detailLoading" class="sf-detail-loading">正在加载报告详情与药残分项…</div>
      <template v-else-if="detailReport">
        <div class="sf-detail-grid">
          <span><b>委托单位：</b>{{ detailReport.entrust || '—' }}</span>
          <span><b>联系人：</b>{{ detailReport.person || '—' }} {{ detailReport.phone || '' }}</span>
          <span><b>塘口位置：</b>{{ detailReport.pondLocationName || detailReport.address || '—' }}</span>
          <span><b>检测单位：</b>{{ detailReport.detOrg || '—' }}</span>
          <span><b>样品名称/编号：</b>{{ detailReport.samCategory || '黄鳝' }} / {{ detailReport.samNumber || '—' }}</span>
          <span><b>检验员：</b>{{ detailReport.inspector || '—' }}</span>
        </div>
        <div v-if="detailItems.length" class="sf-subitems">
          <div class="sf-subitems-head">
            <span>检测子项</span>
            <span>检测值 / 结果</span>
            <span>限值</span>
            <span>结论</span>
          </div>
          <div v-for="(it, idx) in detailItems" :key="it.id ?? idx" class="sf-subitems-row">
            <span>{{ it.itemName || it.detItem || '—' }}</span>
            <span>{{ it.detValue || it.ret || '—' }}{{ it.unit ? ` ${it.unit}` : '' }}</span>
            <span>{{ it.limitValue || '—' }}</span>
            <span :class="{ bad: it.conclusion === '不合格' }">{{ it.conclusion || '—' }}</span>
          </div>
        </div>
      </template>
    </div>

    <div class="dt-foot">
      <span class="dt-count">共 {{ totalCount }} 条 · 第 {{ page }} / {{ pageCount }} 页 · 每页 {{ PAGE_SIZE }} 条</span>
      <div class="dt-pager">
        <button type="button" aria-label="上一页" :disabled="page <= 1" @click="go(page - 1)">‹</button>
        <button
          v-for="n in pageNumbers"
          :key="n"
          type="button"
          :class="{ on: n === page }"
          @click="go(n)"
        >
          {{ n }}
        </button>
        <button type="button" aria-label="下一页" :disabled="page >= pageCount" @click="go(page + 1)">›</button>
      </div>
    </div>
  </el-dialog>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useEscapeClose } from '@/composables/useEscapeClose'
import {
  HS_API_ENABLED,
  getDetectionReport,
  getDetectionReportItems,
  getDetectionReports,
  type HsDetectionReport,
  type HsDetectionReportItem,
} from '@/api/hs-api'
import { DISPOSITION_TEXT } from '../detection-records'
import type { SafetyDetectionRecord } from '../types'

interface DisplayDetectionRow extends SafetyDetectionRecord {
  id?: number
}

const PAGE_SIZE = 20

const props = defineProps<{
  open: boolean
  records: SafetyDetectionRecord[]
}>()

const emit = defineEmits<{
  close: []
}>()

const visible = computed({
  get: () => props.open,
  set: value => {
    if (!value) emit('close')
  },
})

useEscapeClose(visible, () => emit('close'))

const keyword = ref('')
const town = ref('')
const type = ref('')
const conclusion = ref('')
const dateStart = ref('')
const dateEnd = ref('')
const page = ref(1)

/** 真实接口分页状态（失败时自动回退本地 props.records） */
const useRemote = ref(HS_API_ENABLED)
const loading = ref(false)
const remoteTotal = ref(0)
const remoteRows = ref<DisplayDetectionRow[]>([])
let reqSeq = 0
let debounceTimer: number | undefined

/** 单条详情 & 药残子项 */
const selectedId = ref<number | null>(null)
const detailLoading = ref(false)
const detailReport = ref<HsDetectionReport | null>(null)
const detailItems = ref<HsDetectionReportItem[]>([])

function formatDate(raw?: string | null): string {
  if (!raw) return '—'
  return raw.slice(0, 10)
}

function mapReport(r: HsDetectionReport): DisplayDetectionRow {
  const entrustInfo = [r.entrust, r.person ? `(${r.person})` : ''].filter(Boolean).join(' ')
  return {
    id: r.id,
    date: formatDate(r.detDate),
    number: r.number || r.samNumber || '—',
    town: r.pondLocationName || r.address || '—',
    type: r.detItem || '—',
    result: r.ret || '—',
    conclusion: r.conclusion || '—',
    disposition: entrustInfo || (r.conclusion === '不合格' ? DISPOSITION_TEXT : r.detOrg || '—'),
  }
}

async function fetchRemote() {
  if (!HS_API_ENABLED || !props.open) return
  const seq = ++reqSeq
  loading.value = true
  try {
    const res = await getDetectionReports({
      checkKind: 'pond',
      keyword: keyword.value || undefined,
      district: town.value || undefined,
      detItem: type.value || undefined,
      conclusion: conclusion.value || undefined,
      detDateFrom: dateStart.value || undefined,
      detDateTo: dateEnd.value || undefined,
      page: page.value,
      pageSize: PAGE_SIZE,
    })
    if (seq !== reqSeq) return
    useRemote.value = true
    remoteTotal.value = Number(res.total) || 0
    remoteRows.value = (res.list || []).map(mapReport)
  } catch {
    if (seq !== reqSeq) return
    useRemote.value = false
  } finally {
    if (seq === reqSeq) loading.value = false
  }
}

function scheduleFetch() {
  window.clearTimeout(debounceTimer)
  debounceTimer = window.setTimeout(() => {
    void fetchRemote()
  }, 260)
}

async function onSelectRow(row: DisplayDetectionRow) {
  if (row.id == null) return
  if (selectedId.value === row.id) {
    selectedId.value = null
    return
  }
  selectedId.value = row.id
  detailLoading.value = true
  detailReport.value = null
  detailItems.value = []
  try {
    const [report, itemsRes] = await Promise.all([
      getDetectionReport(row.id),
      getDetectionReportItems(row.id, { page: 1, pageSize: 100 }).catch(() => ({
        total: 0,
        page: 1,
        pageSize: 100,
        list: [] as HsDetectionReportItem[],
      })),
    ])
    if (selectedId.value !== row.id) return
    detailReport.value = report
    detailItems.value = itemsRes.list || []
  } catch {
    // 详情加载失败时保持基础信息
  } finally {
    if (selectedId.value === row.id) detailLoading.value = false
  }
}

/* 本地兜底筛选 */
const townOptions = computed(() => Array.from(new Set(props.records.map(r => r.town).filter(Boolean))))
const typeOptions = computed(() => Array.from(new Set(props.records.map(r => r.type).filter(Boolean))))

const filteredLocal = computed(() => {
  const kw = keyword.value.toLowerCase()
  return props.records.filter(r => {
    if (town.value && !r.town.includes(town.value)) return false
    if (type.value && !r.type.includes(type.value)) return false
    if (conclusion.value && r.conclusion !== conclusion.value) return false
    if (dateStart.value && r.date < dateStart.value) return false
    if (dateEnd.value && r.date > dateEnd.value) return false
    if (kw && !`${r.number} ${r.disposition} ${r.result} ${r.town} ${r.type}`.toLowerCase().includes(kw)) return false
    return true
  })
})

const totalCount = computed(() => (useRemote.value ? remoteTotal.value : filteredLocal.value.length))
const pageCount = computed(() => Math.max(1, Math.ceil(totalCount.value / PAGE_SIZE)))
const displayRows = computed<DisplayDetectionRow[]>(() =>
  useRemote.value
    ? remoteRows.value
    : filteredLocal.value.slice((page.value - 1) * PAGE_SIZE, page.value * PAGE_SIZE),
)

const pageNumbers = computed(() => {
  const count = pageCount.value
  const span = 5
  let start = Math.max(1, page.value - Math.floor(span / 2))
  const end = Math.min(count, start + span - 1)
  start = Math.max(1, end - span + 1)
  return Array.from({ length: end - start + 1 }, (_, i) => start + i)
})

function resetFilters() {
  keyword.value = ''
  town.value = ''
  type.value = ''
  conclusion.value = ''
  dateStart.value = ''
  dateEnd.value = ''
  page.value = 1
  selectedId.value = null
}

function go(target: number) {
  const next = Math.min(Math.max(1, target), pageCount.value)
  if (next === page.value) return
  page.value = next
  if (useRemote.value) void fetchRemote()
}

watch([keyword, town, type, conclusion, dateStart, dateEnd], () => {
  page.value = 1
  selectedId.value = null
  if (props.open && HS_API_ENABLED) scheduleFetch()
})

watch(
  () => props.open,
  open => {
    if (open) {
      resetFilters()
      useRemote.value = HS_API_ENABLED
      if (HS_API_ENABLED) void fetchRemote()
    }
  },
)

watch(pageCount, count => {
  if (page.value > count) page.value = count
})
</script>

<style>
.el-dialog.xt-dialog.xt-detail-dialog.drd-dialog {
  width: 1200px;
}
.drd-dialog .drd-cols {
  grid-template-columns: 110px 170px 130px 140px 88px 82px 370px;
}
.drd-dialog .dt-row .no,
.drd-dialog .dt-row .town,
.drd-dialog .dt-row .typ,
.drd-dialog .dt-row .disp {
  min-width: 0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.drd-dialog .dt-row .bad {
  font-weight: 700;
  color: var(--red);
}
</style>
