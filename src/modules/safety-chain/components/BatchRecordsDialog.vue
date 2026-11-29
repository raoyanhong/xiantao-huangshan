<template>
  <el-dialog
    v-model="visible"
    class="xt-dialog xt-detail-dialog brd-dialog"
    width="920px"
    append-to="#stage"
    align-center
    :lock-scroll="false"
    :z-index="90"
    :show-close="false"
    modal-class="xt-mask"
    aria-label="入市批批检结果"
  >
    <template #header>
      <div class="dt-head">
        <span class="dt-dia" />
        <div class="dt-txt">
          <h2>入市批批检结果</h2>
        </div>
        <button class="dt-close" type="button" aria-label="关闭" @click="visible = false">✕</button>
      </div>
    </template>

    <div class="sf-filter-bar">
      <input
        v-model.trim="keyword"
        class="sf-input"
        type="text"
        placeholder="搜索编号 / 委托单位 / 联系人 / 样品编号"
      />
      <select v-if="!useRemote" v-model="itemFilter" class="sf-select" aria-label="检测项目">
        <option value="">全部项目</option>
        <option v-for="t in itemOptions" :key="t" :value="t">{{ t }}</option>
      </select>
      <input v-else v-model.trim="itemFilter" class="sf-input sf-input-sm" type="text" placeholder="检测项目" />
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

    <div class="dt-table brd-table">
      <div class="dt-scroll">
        <div class="dt-thead brd-cols">
          <span>检测日期</span>
          <span>报告/批次号</span>
          <span>委托单位 / 货主</span>
          <span>检测项目</span>
          <span>结果</span>
          <span class="r">结论</span>
        </div>
        <div v-if="loading" class="sf-empty">正在加载入市批批检记录…</div>
        <div v-else-if="!displayRows.length" class="sf-empty">暂无符合筛选条件的批批检记录</div>
        <div
          v-for="(row, index) in displayRows"
          :key="`${row.id ?? row.batch}-${index}`"
          class="dt-row brd-cols"
          :class="{ 'is-clickable': row.id != null, 'is-selected': selectedId === row.id && row.id != null }"
          @click="onSelectRow(row)"
        >
          <span class="dt-date">{{ row.date }}</span>
          <span class="no" :title="row.batch">{{ row.batch }}</span>
          <span class="origin" :title="row.origin">{{ row.origin }}</span>
          <span class="item" :title="row.item">{{ row.item }}</span>
          <span class="res">{{ row.result }}</span>
          <span class="r con" :class="{ bad: row.conclusion === '不合格' }">{{ row.conclusion }}</span>
        </div>
      </div>
    </div>

    <div v-if="selectedId != null" class="sf-detail-box">
      <div class="sf-detail-head">
        <span>批批检报告详情 · {{ detailReport?.number || `#${selectedId}` }}</span>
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
          <span><b>地址/塘口：</b>{{ detailReport.pondLocationName || detailReport.address || '—' }}</span>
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
import type { SafetyBatchRecord } from '../types'

interface DisplayBatchRow extends SafetyBatchRecord {
  id?: number
}

const PAGE_SIZE = 20

const props = defineProps<{
  open: boolean
  records: SafetyBatchRecord[]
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
const itemFilter = ref('')
const conclusion = ref('')
const dateStart = ref('')
const dateEnd = ref('')
const page = ref(1)

const useRemote = ref(HS_API_ENABLED)
const loading = ref(false)
const remoteTotal = ref(0)
const remoteRows = ref<DisplayBatchRow[]>([])
let reqSeq = 0
let debounceTimer: number | undefined

const selectedId = ref<number | null>(null)
const detailLoading = ref(false)
const detailReport = ref<HsDetectionReport | null>(null)
const detailItems = ref<HsDetectionReportItem[]>([])

function formatDate(raw?: string | null): string {
  if (!raw) return '—'
  return raw.slice(0, 10)
}

function mapReport(r: HsDetectionReport): DisplayBatchRow {
  const origin = [r.entrust, r.person].filter(Boolean).join(' · ') || r.address || '—'
  return {
    id: r.id,
    date: formatDate(r.detDate),
    batch: r.number || r.samNumber || '—',
    origin,
    item: r.detItem || '—',
    result: r.ret || '—',
    conclusion: r.conclusion || '—',
  }
}

async function fetchRemote() {
  if (!HS_API_ENABLED || !props.open) return
  const seq = ++reqSeq
  loading.value = true
  try {
    const res = await getDetectionReports({
      checkKind: 'market',
      keyword: keyword.value || undefined,
      detItem: itemFilter.value || undefined,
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

async function onSelectRow(row: DisplayBatchRow) {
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
    // 详情失败忽略
  } finally {
    if (selectedId.value === row.id) detailLoading.value = false
  }
}

const itemOptions = computed(() => Array.from(new Set(props.records.map(r => r.item).filter(Boolean))))

const filteredLocal = computed(() => {
  const kw = keyword.value.toLowerCase()
  return props.records.filter(r => {
    if (itemFilter.value && !r.item.includes(itemFilter.value)) return false
    if (conclusion.value && r.conclusion !== conclusion.value) return false
    if (dateStart.value && r.date < dateStart.value) return false
    if (dateEnd.value && r.date > dateEnd.value) return false
    if (kw && !`${r.batch} ${r.origin} ${r.result} ${r.item}`.toLowerCase().includes(kw)) return false
    return true
  })
})

const totalCount = computed(() => (useRemote.value ? remoteTotal.value : filteredLocal.value.length))
const pageCount = computed(() => Math.max(1, Math.ceil(totalCount.value / PAGE_SIZE)))
const displayRows = computed<DisplayBatchRow[]>(() =>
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
  itemFilter.value = ''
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

watch([keyword, itemFilter, conclusion, dateStart, dateEnd], () => {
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
.el-dialog.xt-dialog.xt-detail-dialog.brd-dialog {
  width: 920px;
}
.brd-dialog .brd-cols {
  grid-template-columns: 112px 176px 210px 156px 94px 82px;
}
.brd-dialog .dt-row .no,
.brd-dialog .dt-row .origin,
.brd-dialog .dt-row .item {
  min-width: 0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.brd-dialog .dt-row .bad {
  font-weight: 700;
  color: var(--red);
}
</style>
