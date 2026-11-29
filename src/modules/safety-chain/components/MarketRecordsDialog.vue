<template>
  <el-dialog
    v-model="visible"
    class="xt-dialog xt-detail-dialog mrd-dialog"
    width="1260px"
    append-to="#stage"
    align-center
    :lock-scroll="false"
    :z-index="90"
    :show-close="false"
    modal-class="xt-mask"
    aria-label="市场抽检结果"
  >
    <template #header>
      <div class="dt-head">
        <span class="dt-dia" />
        <div class="dt-txt">
          <h2>市场抽检结果</h2>
        </div>
        <button class="dt-close" type="button" aria-label="关闭" @click="visible = false">✕</button>
      </div>
    </template>

    <div class="sf-filter-bar">
      <input
        v-model.trim="keyword"
        class="sf-input"
        type="text"
        placeholder="搜索市场 / 供货商 / 检测单位 / 人员 / 项目"
      />
      <select v-model="regionFilter" class="sf-select" aria-label="区县">
        <option value="">全部区县</option>
        <option v-for="r in regionOptions" :key="r" :value="r">{{ r }}</option>
      </select>
      <select v-model="itemFilter" class="sf-select" aria-label="检测项目">
        <option value="">全部项目</option>
        <option v-for="t in itemOptions" :key="t" :value="t">{{ t }}</option>
      </select>
      <select v-model="fastCarFilter" class="sf-select" aria-label="是否快检车">
        <option value="">快检车(全部)</option>
        <option v-for="f in fastCarOptions" :key="f" :value="f">快检车: {{ f }}</option>
      </select>
      <select v-model="conclusion" class="sf-select" aria-label="结论">
        <option value="">全部结论</option>
        <option v-for="c in conclusionOptions" :key="c" :value="c">{{ c }}</option>
      </select>
      <input v-model="dateStart" class="sf-date" type="date" aria-label="开始日期" />
      <span class="sf-sep">至</span>
      <input v-model="dateEnd" class="sf-date" type="date" aria-label="结束日期" />
      <button class="sf-reset" type="button" @click="resetFilters">重置</button>
      <span class="sf-stat">共 <b>{{ totalCount }}</b> 条</span>
    </div>

    <div class="dt-table mrd-table">
      <div class="dt-scroll">
        <div class="dt-thead mrd-cols">
          <span>检测日期</span>
          <span>区县</span>
          <span>被检单位 / 市场</span>
          <span>检测项目</span>
          <span>检测值</span>
          <span>限值</span>
          <span>检测单位</span>
          <span>检测人员</span>
          <span>是否快检车</span>
          <span class="r">结论</span>
        </div>
        <div v-if="loading" class="sf-empty">正在加载市场抽查记录…</div>
        <div v-else-if="!displayRows.length" class="sf-empty">暂无符合筛选条件的市场抽检记录</div>
        <div
          v-for="(row, index) in displayRows"
          :key="`${row.id ?? row.date}-${row.marketFull}-${index}`"
          class="dt-row mrd-cols"
          :class="{ 'is-clickable': row.id != null, 'is-selected': selectedId === row.id && row.id != null }"
          @click="onSelectRow(row)"
        >
          <span class="dt-date">{{ row.date }}</span>
          <span class="region" :title="row.region">{{ row.region }}</span>
          <span class="mkt" :title="row.marketFull">{{ row.marketFull }}</span>
          <span class="item" :title="row.item">{{ row.item }}</span>
          <span class="val">{{ row.value }}</span>
          <span class="lim">{{ row.limit }}</span>
          <span class="unit" :title="row.unit">{{ row.unit }}</span>
          <span class="person" :title="row.tester">{{ row.tester }}</span>
          <span class="car">{{ row.fastCar }}</span>
          <span class="r res" :class="{ bad: row.conclusion === '不合格' }">{{ row.conclusion }}</span>
        </div>
      </div>
    </div>

    <div v-if="selectedId != null" class="sf-detail-box">
      <div class="sf-detail-head">
        <span>市场抽查详情 · {{ detailRecord?.inspectedUnit || `#${selectedId}` }}</span>
        <button type="button" class="sf-detail-close" @click="selectedId = null">收起</button>
      </div>
      <div v-if="detailLoading" class="sf-detail-loading">正在加载市场抽查详情…</div>
      <div v-else-if="detailRecord" class="sf-detail-grid">
        <span><b>市州 / 区县：</b>{{ [detailRecord.city, detailRecord.district].filter(Boolean).join(' · ') || '—' }}</span>
        <span><b>被检测单位：</b>{{ detailRecord.inspectedUnit || '—' }}</span>
        <span><b>供货商/生产者：</b>{{ detailRecord.supplierName || '—' }}</span>
        <span><b>样品名称/产地：</b>{{ detailRecord.sampleName || '黄鳝' }}（{{ detailRecord.sampleOrigin || '—' }}）</span>
        <span><b>检测项目/值：</b>{{ detailRecord.detItem || '—' }} · {{ detailRecord.detValue || '—' }}（限值 {{ detailRecord.limitValue || '—' }}）</span>
        <span><b>处置情况：</b>{{ detailRecord.isHandled || '—' }}{{ detailRecord.handleInfo ? ` · ${detailRecord.handleInfo}` : '' }}</span>
      </div>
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
  getMarketQuickCheck,
  getMarketQuickCheckDetItems,
  getMarketQuickCheckDetResults,
  getMarketQuickCheckDistricts,
  getMarketQuickChecks,
  type HsMarketQuickCheck,
} from '@/api/hs-api'

interface MarketRow {
  id?: number
  date: string
  region: string
  item: string
  value: string
  limit: string
  conclusion: string
  unit: string
  tester: string
  fastCar: string
  market: string
  marketFull: string
}

const PAGE_SIZE = 20

const props = defineProps<{
  open: boolean
  records: MarketRow[]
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
const regionFilter = ref('')
const itemFilter = ref('')
const fastCarFilter = ref('')
const conclusion = ref('')
const dateStart = ref('')
const dateEnd = ref('')
const page = ref(1)

const useRemote = ref(HS_API_ENABLED)
const loading = ref(false)
const remoteTotal = ref(0)
const remoteRows = ref<MarketRow[]>([])
const remoteDistricts = ref<string[]>([])
const remoteDetItems = ref<string[]>([])
const remoteDetResults = ref<string[]>([])
let optionsLoaded = false
let reqSeq = 0
let debounceTimer: number | undefined

const selectedId = ref<number | null>(null)
const detailLoading = ref(false)
const detailRecord = ref<HsMarketQuickCheck | null>(null)

function formatDate(raw?: string | null): string {
  if (!raw) return '—'
  return raw.slice(0, 10)
}

function mapQuickCheck(r: HsMarketQuickCheck): MarketRow {
  const mkt = r.inspectedUnit || r.supplierName || '—'
  return {
    id: r.id,
    date: formatDate(r.detDate),
    region: r.district || r.city || '—',
    market: mkt,
    marketFull: mkt,
    item: r.detItem || '—',
    value: r.detValue || '—',
    limit: r.limitValue || '—',
    unit: r.detOrg || '—',
    tester: r.inspector || '—',
    fastCar: r.isQuickCar || '—',
    conclusion: r.detResult || '—',
  }
}

async function loadFilterOptions() {
  if (!HS_API_ENABLED || optionsLoaded) return
  try {
    const [districts, items, results] = await Promise.all([
      getMarketQuickCheckDistricts(),
      getMarketQuickCheckDetItems(),
      getMarketQuickCheckDetResults(),
    ])
    remoteDistricts.value = (districts || []).filter(Boolean)
    remoteDetItems.value = (items || []).filter(Boolean)
    remoteDetResults.value = (results || []).filter(Boolean)
    optionsLoaded = true
  } catch {
    // 筛选项拉取失败时自动退回本地选项
  }
}

async function fetchRemote() {
  if (!HS_API_ENABLED || !props.open) return
  const seq = ++reqSeq
  loading.value = true
  try {
    const res = await getMarketQuickChecks({
      keyword: keyword.value || undefined,
      district: regionFilter.value || undefined,
      detItem: itemFilter.value || undefined,
      detResult: conclusion.value || undefined,
      dateFrom: dateStart.value || undefined,
      dateTo: dateEnd.value || undefined,
      validSupplierOnly: true,
      page: page.value,
      pageSize: PAGE_SIZE,
    })
    if (seq !== reqSeq) return
    useRemote.value = true
    remoteTotal.value = Number(res.total) || 0
    remoteRows.value = (res.list || []).map(mapQuickCheck)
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

async function onSelectRow(row: MarketRow) {
  if (row.id == null) return
  if (selectedId.value === row.id) {
    selectedId.value = null
    return
  }
  selectedId.value = row.id
  detailLoading.value = true
  detailRecord.value = null
  try {
    const detail = await getMarketQuickCheck(row.id)
    if (selectedId.value !== row.id) return
    detailRecord.value = detail
  } catch {
    // 详情失败忽略
  } finally {
    if (selectedId.value === row.id) detailLoading.value = false
  }
}

const regionOptions = computed(() =>
  useRemote.value && remoteDistricts.value.length
    ? remoteDistricts.value
    : Array.from(new Set(props.records.map(r => r.region).filter(Boolean))),
)
const itemOptions = computed(() =>
  useRemote.value && remoteDetItems.value.length
    ? remoteDetItems.value
    : Array.from(new Set(props.records.map(r => r.item).filter(Boolean))),
)
const fastCarOptions = computed(() => {
  const source = useRemote.value ? remoteRows.value : props.records
  const opts = Array.from(new Set(source.map(r => r.fastCar).filter(v => v && v !== '—')))
  return opts.length ? opts : ['是', '否']
})
const conclusionOptions = computed(() =>
  useRemote.value && remoteDetResults.value.length
    ? remoteDetResults.value
    : Array.from(new Set(props.records.map(r => r.conclusion).filter(Boolean))),
)

const filteredLocal = computed(() => {
  const kw = keyword.value.toLowerCase()
  return props.records.filter(r => {
    if (regionFilter.value && r.region !== regionFilter.value) return false
    if (itemFilter.value && r.item !== itemFilter.value) return false
    if (fastCarFilter.value && r.fastCar !== fastCarFilter.value) return false
    if (conclusion.value && r.conclusion !== conclusion.value) return false
    if (dateStart.value && r.date < dateStart.value) return false
    if (dateEnd.value && r.date > dateEnd.value) return false
    if (kw && !`${r.marketFull} ${r.unit} ${r.tester} ${r.item}`.toLowerCase().includes(kw)) return false
    return true
  })
})

const totalCount = computed(() => (useRemote.value ? remoteTotal.value : filteredLocal.value.length))
const pageCount = computed(() => Math.max(1, Math.ceil(totalCount.value / PAGE_SIZE)))
const displayRows = computed<MarketRow[]>(() => {
  if (useRemote.value) {
    return fastCarFilter.value
      ? remoteRows.value.filter(r => r.fastCar === fastCarFilter.value)
      : remoteRows.value
  }
  return filteredLocal.value.slice((page.value - 1) * PAGE_SIZE, page.value * PAGE_SIZE)
})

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
  regionFilter.value = ''
  itemFilter.value = ''
  fastCarFilter.value = ''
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

watch([keyword, regionFilter, itemFilter, conclusion, dateStart, dateEnd], () => {
  page.value = 1
  selectedId.value = null
  if (props.open && HS_API_ENABLED) scheduleFetch()
})

watch(fastCarFilter, () => {
  if (!useRemote.value) page.value = 1
})

watch(
  () => props.open,
  open => {
    if (open) {
      resetFilters()
      useRemote.value = HS_API_ENABLED
      if (HS_API_ENABLED) {
        void loadFilterOptions()
        void fetchRemote()
      }
    }
  },
)

watch(pageCount, count => {
  if (page.value > count) page.value = count
})
</script>

<style>
.el-dialog.xt-dialog.xt-detail-dialog.mrd-dialog {
  width: 1260px;
}
.mrd-dialog .mrd-cols {
  grid-template-columns: 101px 138px 206px 98px 71px 62px 160px 130px 84px 76px;
}
.mrd-dialog .dt-row .region,
.mrd-dialog .dt-row .mkt,
.mrd-dialog .dt-row .item,
.mrd-dialog .dt-row .unit,
.mrd-dialog .dt-row .person {
  min-width: 0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.mrd-dialog .dt-row .res {
  font-weight: 700;
  color: var(--green);
}
.mrd-dialog .dt-row .res.bad {
  color: var(--red);
}
</style>
