<template>
  <el-dialog
    v-model="visible"
    class="xt-dialog xt-detail-dialog brd-dialog"
    width="780px"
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
      <span class="dt-count">第 {{ page }} / {{ pageCount }} 页 · 每页 {{ PAGE_SIZE }} 条</span>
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

const page = ref(1)
const pageCount = computed(() => Math.max(1, Math.ceil(props.records.length / PAGE_SIZE)))
const pageRows = computed(() =>
  props.records.slice((page.value - 1) * PAGE_SIZE, page.value * PAGE_SIZE),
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

watch(
  () => props.open,
  open => {
    if (open) page.value = 1
  },
)

watch(pageCount, count => {
  if (page.value > count) page.value = count
})
</script>

<style>
/* 六列在 780px 弹框内固定分配，合计与表体可用宽度一致，不产生横向滚动 */
.brd-dialog .brd-cols {
  grid-template-columns: 110px 150px 140px 120px 80px 78px;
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
