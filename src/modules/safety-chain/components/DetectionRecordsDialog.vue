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
      <input v-model.trim="keyword" class="sf-input" type="text" placeholder="搜索编号 / 处置环节" />
      <select v-model="town" class="sf-select" aria-label="所属镇">
        <option value="">全部镇</option>
        <option v-for="t in townOptions" :key="t" :value="t">{{ t }}</option>
      </select>
      <select v-model="type" class="sf-select" aria-label="检测类型">
        <option value="">全部类型</option>
        <option v-for="t in typeOptions" :key="t" :value="t">{{ t }}</option>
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

    <div class="dt-table drd-table">
      <div class="dt-scroll">
        <div class="dt-thead drd-cols">
          <span>检测日期</span>
          <span>检测编号</span>
          <span>镇</span>
          <span>检测类型</span>
          <span>检测结果</span>
          <span>结论</span>
          <span>处置环节</span>
        </div>
        <div v-if="!pageRows.length" class="sf-empty">暂无符合筛选条件的检测记录</div>
        <div v-for="(row, index) in pageRows" :key="`${row.number}-${index}`" class="dt-row drd-cols">
          <span class="dt-date">{{ row.date }}</span>
          <span class="no" :title="row.number">{{ row.number }}</span>
          <span class="town">{{ row.town }}</span>
          <span class="typ">{{ row.type }}</span>
          <span class="res">{{ row.result }}</span>
          <span class="con" :class="{ bad: row.conclusion === '不合格' }">{{ row.conclusion }}</span>
          <span class="disp" :title="row.disposition">{{ row.disposition }}</span>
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
import type { SafetyDetectionRecord } from '../types'

const PAGE_SIZE = 20

const props = defineProps<{
  open: boolean
  records: SafetyDetectionRecord[]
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
const town = ref('')
const type = ref('')
const conclusion = ref('')
const dateStart = ref('')
const dateEnd = ref('')

const townOptions = computed(() => Array.from(new Set(props.records.map(r => r.town).filter(Boolean))))
const typeOptions = computed(() => Array.from(new Set(props.records.map(r => r.type).filter(Boolean))))
const conclusionOptions = computed(() => Array.from(new Set(props.records.map(r => r.conclusion).filter(Boolean))))

const filteredRecords = computed(() => {
  const kw = keyword.value.toLowerCase()
  return props.records.filter(r => {
    if (town.value && r.town !== town.value) return false
    if (type.value && r.type !== type.value) return false
    if (conclusion.value && r.conclusion !== conclusion.value) return false
    if (dateStart.value && r.date < dateStart.value) return false
    if (dateEnd.value && r.date > dateEnd.value) return false
    if (kw && !`${r.number} ${r.disposition} ${r.result}`.toLowerCase().includes(kw)) return false
    return true
  })
})

function resetFilters() {
  keyword.value = ''
  town.value = ''
  type.value = ''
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

watch([keyword, town, type, conclusion, dateStart, dateEnd], () => {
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
/* 七列在 1200px 弹框内按内容宽度固定分配，合计与表体可用宽度一致，不产生横向滚动 */
.el-dialog.xt-dialog.xt-detail-dialog.drd-dialog {
  width: 1200px;
}
.drd-dialog .drd-cols {
  grid-template-columns: 110px 170px 110px 120px 96px 96px 388px;
}
.drd-dialog .dt-row .no,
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
