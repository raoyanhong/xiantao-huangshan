<template>
  <el-dialog
    v-model="visible"
    class="xt-dialog xt-detail-dialog brd-dialog"
    width="860px"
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
      <input v-model.trim="keyword" class="sf-input" type="text" placeholder="搜索批次号 / 产地货主" />
      <select v-model="itemFilter" class="sf-select" aria-label="检测项目">
        <option value="">全部项目</option>
        <option v-for="t in itemOptions" :key="t" :value="t">{{ t }}</option>
      </select>
      <select v-model="conclusion" class="sf-select" aria-label="结论">
        <option value="">全部结论</option>
        <option v-for="c in conclusionOptions" :key="c" :value="c">{{ c }}</option>
      </select>
      <input v-model="dateStart" class="sf-date" type="date" aria-label="开始日期" />
      <span class="sf-sep">至</span>
      <input v-model="dateEnd" class="sf-date" type="date" aria-label="结束日期" />
      <button class="sf-reset" type="button" @click="resetFilters">重置</button>
      <span class="sf-stat">共 <b>{{ filteredRecords.length }}</b> 条</span>
    </div>

    <div class="dt-table brd-table">
      <div class="dt-scroll">
        <div class="dt-thead brd-cols">
          <span>检测日期</span>
          <span>批次号</span>
          <span>产地/货主</span>
          <span>检测项目</span>
          <span>结果</span>
          <span class="r">结论</span>
        </div>
        <div v-if="!pageRows.length" class="sf-empty">暂无符合筛选条件的批批检记录</div>
        <div v-for="(row, index) in pageRows" :key="`${row.batch}-${index}`" class="dt-row brd-cols">
          <span class="dt-date">{{ row.date }}</span>
          <span class="no">{{ row.batch }}</span>
          <span class="origin" :title="row.origin">{{ row.origin }}</span>
          <span class="item">{{ row.item }}</span>
          <span class="res">{{ row.result }}</span>
          <span class="r con" :class="{ bad: row.conclusion === '不合格' }">{{ row.conclusion }}</span>
        </div>
      </div>
    </div>

    <div class="dt-foot">
      <span class="dt-count">共 {{ filteredRecords.length }} 条 · 第 {{ page }} / {{ pageCount }} 页 · 每页 {{ PAGE_SIZE }} 条</span>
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
import type { SafetyBatchRecord } from '../types'

const PAGE_SIZE = 20

const props = defineProps<{
  open: boolean
  records: SafetyBatchRecord[]
}>()

const emit = defineEmits<{
  close: []
}>()

/** el-dialog 双向绑定：关闭时交给父级收口 */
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

const itemOptions = computed(() => Array.from(new Set(props.records.map(r => r.item).filter(Boolean))))
const conclusionOptions = computed(() => Array.from(new Set(props.records.map(r => r.conclusion).filter(Boolean))))

const filteredRecords = computed(() => {
  const kw = keyword.value.toLowerCase()
  return props.records.filter(r => {
    if (itemFilter.value && r.item !== itemFilter.value) return false
    if (conclusion.value && r.conclusion !== conclusion.value) return false
    if (dateStart.value && r.date < dateStart.value) return false
    if (dateEnd.value && r.date > dateEnd.value) return false
    if (kw && !`${r.batch} ${r.origin} ${r.result}`.toLowerCase().includes(kw)) return false
    return true
  })
})

function resetFilters() {
  keyword.value = ''
  itemFilter.value = ''
  conclusion.value = ''
  dateStart.value = ''
  dateEnd.value = ''
  page.value = 1
}

const page = ref(1)
const pageCount = computed(() => Math.max(1, Math.ceil(filteredRecords.value.length / PAGE_SIZE)))
const pageRows = computed(() =>
  filteredRecords.value.slice((page.value - 1) * PAGE_SIZE, page.value * PAGE_SIZE),
)

const pageNumbers = computed(() => {
  const count = pageCount.value
  const span = 5
  let start = Math.max(1, page.value - Math.floor(span / 2))
  const end = Math.min(count, start + span - 1)
  start = Math.max(1, end - span + 1)
  return Array.from({ length: end - start + 1 }, (_, i) => start + i)
})

function go(target: number) {
  const next = Math.min(Math.max(1, target), pageCount.value)
  if (next === page.value) return
  page.value = next
}

watch([keyword, itemFilter, conclusion, dateStart, dateEnd], () => {
  page.value = 1
})

watch(
  () => props.open,
  open => {
    if (open) resetFilters()
  },
)

watch(pageCount, count => {
  if (page.value > count) page.value = count
})
</script>

<style>
/* 六列在 860px 弹框内固定分配，合计与表体可用宽度一致，不产生横向滚动 */
.el-dialog.xt-dialog.xt-detail-dialog.brd-dialog {
  width: 860px;
}
.brd-dialog .brd-cols {
  grid-template-columns: 116px 168px 180px 136px 90px 80px;
}
.brd-dialog .dt-row .origin {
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
