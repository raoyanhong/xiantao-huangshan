<template>
  <el-dialog
    v-model="open"
    class="xt-dialog xt-detail-dialog disposal-records"
    append-to="#stage"
    align-center
    :lock-scroll="false"
    :z-index="90"
    :show-close="false"
    modal-class="xt-mask"
    :aria-label="title"
  >
    <template #header>
      <div class="dt-head">
        <span class="dt-dia" />
        <div class="dt-txt"><h2>{{ title }}</h2></div>
        <button class="dt-close" type="button" aria-label="关闭" @click="open = false">✕</button>
      </div>
    </template>

    <div v-if="remote" class="sf-filter-bar">
      <input v-model.trim="keyword" class="sf-input" aria-label="搜索处置事件" placeholder="搜索事件 / 当事人 / 报告编号" />
      <select v-model="source" class="sf-select" aria-label="来源板块">
        <option value="">全部来源</option>
        <option value="pond">塘口普检</option>
        <option value="market">入市批批检</option>
        <option value="market_quick_check">市场抽查</option>
      </select>
      <select v-if="districts.length" v-model="district" class="sf-select" aria-label="区镇">
        <option value="">全部区镇</option>
        <option v-for="name in districts" :key="name">{{ name }}</option>
      </select>
      <input v-else v-model.trim="district" class="sf-input sf-input-sm" aria-label="区镇" placeholder="输入区镇全称" />
      <input v-model="dateFrom" class="sf-date" type="date" aria-label="开始日期" />
      <span class="sf-sep">至</span>
      <input v-model="dateTo" class="sf-date" type="date" aria-label="结束日期" />
      <button class="sf-reset" type="button" @click="reset">重置</button>
    </div>

    <div class="dt-table">
      <div class="dt-scroll">
        <div class="dt-thead disposal-cols">
          <span>事件时间</span><span>处置事件</span><span>来源板块</span><span>区镇</span><span>处置状态</span><span>操作</span>
        </div>
        <div v-for="row in displayRows" :key="row.id" class="dt-row disposal-cols">
          <span>{{ disposalTime(row.eventTime) }}</span>
          <button class="disposal-title" type="button" :title="row.eventTitle" @click="emit('select', row)">{{ row.eventTitle }}</button>
          <span>{{ row.sourceTypeName || '—' }}</span><span>{{ row.district || '—' }}</span><span>{{ row.disposalStatus }}</span>
          <button
            class="cp-topic-more"
            type="button"
            :disabled="!disposalCoordinates(row)"
            :title="disposalCoordinates(row) ? '地图定位' : '暂无定位坐标'"
            @click="emit('locate', row)"
          >地图定位</button>
        </div>
        <div v-if="loading || dateInvalid || failed || !displayRows.length" class="dt-empty" role="status">
          <template v-if="dateInvalid">结束日期须在开始日期当天或之后</template>
          <template v-else-if="loading">正在加载处置事件…</template>
          <template v-else-if="failed">处置列表加载失败 <button class="cp-topic-more" type="button" @click="retry++">重试</button></template>
          <template v-else>暂无{{ status }}记录</template>
        </div>
      </div>
    </div>

    <div v-if="!loading && !failed && !dateInvalid" class="dt-foot">
      <span class="dt-count">共 {{ displayTotal }} 条 · 第 {{ page }} / {{ pageCount }} 页 · 每页 {{ PAGE_SIZE }} 条</span>
      <div class="dt-pager">
        <button type="button" :disabled="page <= 1" @click="page--">上一页</button>
        <button type="button" :disabled="page >= pageCount" @click="page++">下一页</button>
      </div>
    </div>
  </el-dialog>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type { DetectionRangeType } from '@/api/hs-api'
import {
  getDisposalDistricts, getDisposals, type DisposalRow, type DisposalSource, type DisposalStatusName,
} from '@/api/modules/detection-disposals'
import { disposalCoordinates, disposalTime } from '../disposal'

const open = defineModel<boolean>({ required: true })
const props = defineProps<{
  status: DisposalStatusName
  demoRows: DisposalRow[]
  remote: boolean
  rangeType: DetectionRangeType
  revision: number
}>()
const emit = defineEmits<{ select: [row: DisposalRow]; locate: [row: DisposalRow] }>()
const PAGE_SIZE = 10
const title = computed(() => `${props.status}处置事件`)
const keyword = ref('')
const district = ref('')
const source = ref<DisposalSource | ''>('')
const dateFrom = ref('')
const dateTo = ref('')
const page = ref(1)
const retry = ref(0)
const districts = ref<string[]>([])
const rows = ref<DisposalRow[]>([])
const total = ref(0)
const loading = ref(false)
const failed = ref(false)
const dateInvalid = computed(() => Boolean(dateFrom.value && dateTo.value && dateFrom.value > dateTo.value))
const displayRows = computed(() => props.remote ? rows.value : props.demoRows.slice((page.value - 1) * PAGE_SIZE, page.value * PAGE_SIZE))
const displayTotal = computed(() => props.remote ? total.value : props.demoRows.length)
const pageCount = computed(() => Math.max(1, Math.ceil(displayTotal.value / PAGE_SIZE)))

function reset() {
  keyword.value = ''
  district.value = ''
  source.value = ''
  dateFrom.value = ''
  dateTo.value = ''
  page.value = 1
}

watch(open, visible => {
  if (!visible) return
  reset()
  if (props.remote && !districts.value.length) {
    void getDisposalDistricts().then(result => { districts.value = result }).catch(() => {
      // 下拉接口失败时仍可输入区镇全称。
    })
  }
})

watch([() => props.status, () => props.rangeType, keyword, district, source, dateFrom, dateTo], () => { page.value = 1 })

watch([open, () => props.status, keyword, district, source, dateFrom, dateTo, page, retry, () => props.rangeType, () => props.revision],
  ([visible, status, search, area, sourceType, from, to, currentPage, , rangeType], previous, onCleanup) => {
    rows.value = []
    total.value = 0
    failed.value = false
    loading.value = false
    if (!visible || !props.remote || dateInvalid.value) return
    loading.value = true
    let current = true

    // 条件变化即作废旧请求，关键字防抖期间也不会显示上次查询的回包。
    const timer = window.setTimeout(async () => {
      try {
        const result = await getDisposals({
          disposalStatus: status, keyword: search, district: area, sourceType: sourceType || undefined,
          rangeType: from || to ? undefined : rangeType,
          dateFrom: from, dateTo: to ? `${to} 23:59:59` : undefined, page: currentPage, pageSize: PAGE_SIZE,
        })
        if (!current) return
        const lastPage = Math.max(1, Math.ceil(result.total / PAGE_SIZE))
        if (currentPage > lastPage) {
          page.value = lastPage
          return
        }
        rows.value = result.list
        total.value = result.total
      } catch {
        if (current) failed.value = true
      } finally {
        if (current) loading.value = false
      }
    }, previous[0] && search !== previous[2] ? 260 : 0)
    onCleanup(() => {
      current = false
      window.clearTimeout(timer)
    })
  },
)
</script>

<style scoped>
:global(.el-dialog.xt-dialog.xt-detail-dialog.disposal-records) {
  max-height: min(600px, calc(100% - 40px));
}
.sf-filter-bar .sf-input {
  width: 150px;
}
.sf-filter-bar .sf-select,
.sf-filter-bar .sf-input-sm {
  width: 108px;
  min-width: 0;
}
.sf-filter-bar .sf-date {
  width: 118px;
}
.disposal-cols {
  grid-template-columns: 145px minmax(0, 1fr) 105px 95px 75px 90px;
}
.disposal-title {
  min-width: 0;
  padding: 0;
  border: 0;
  background: transparent;
  color: inherit;
  text-align: left;
  text-overflow: ellipsis;
  white-space: nowrap;
  overflow: hidden;
  cursor: pointer;
}
.disposal-title:hover {
  text-decoration: underline;
}
.cp-topic-more:disabled {
  opacity: 0.5;
  cursor: default;
}
</style>
