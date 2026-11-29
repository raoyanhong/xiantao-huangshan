<template>
  <div ref="host" class="cp-rec-fill" :style="{ '--cp-flow-dur': scrollDuration }">
    <FlowTable
      :columns="columns"
      :aligns="aligns"
      :wrapper-class="wrapperClass"
      :fill="!overflow"
      :tall="overflow"
    >
      <div v-for="(record, index) in displayRows" :key="index" class="cp-flowrow">
        <template v-if="record">
          <span class="dt2">{{ record.date }}</span>
          <template v-if="marketColumn">
            <span class="mkt" :title="record.marketFull || record.market">{{ record.market }}</span>
            <span class="pr">{{ record.item }}</span>
            <span class="unit" :title="record.unit">{{ record.unit }}</span>
            <span class="person" :title="record.tester">{{ record.tester }}</span>
          </template>
          <template v-else-if="batchColumn">
            <span class="no">{{ record.batch }}</span>
            <span class="origin" :title="record.origin">{{ record.origin }}</span>
            <span class="pr">{{ record.item }}</span>
            <span class="res">{{ record.result }}</span>
          </template>
          <template v-else>
            <span class="no">{{ record.number }}</span>
            <span class="res">{{ record.result }}</span>
            <span class="typ">{{ record.type }}</span>
          </template>
          <span class="ok" :class="{ bad: record.conclusion === '不合格' }">{{ record.conclusion }}</span>
        </template>
        <template v-else>
          <span v-for="cell in cellCount" :key="cell" />
        </template>
      </div>
    </FlowTable>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import FlowTable from '@/components/data-widgets/FlowTable.vue'

type RecordRow = {
  date: string
  /** 结论 */
  conclusion: string
  /** 检测编号，塘口普检结果使用 */
  number?: string
  /** 检测结果，塘口普检结果使用 */
  result?: string
  /** 检测类型，塘口普检结果使用 */
  type?: string
  /** 市场简称，仅 market-column 模式使用 */
  market?: string
  /** 市场全称，作为简称的 title 提示 */
  marketFull?: string
  /** 检测项目，仅 market-column 模式使用 */
  item?: string
  /** 检测单位，仅 market-column 模式使用 */
  unit?: string
  /** 检测人员，仅 market-column 模式使用 */
  tester?: string
  /** 批次号，仅 batch-column 模式使用 */
  batch?: string
  /** 产地 / 货主，仅 batch-column 模式使用 */
  origin?: string
}

const props = defineProps<{
  records: RecordRow[]
  /** 市场抽检结果：在检测日期后插入「市场」列 */
  marketColumn?: boolean
  /** 入市批批检结果：检测日期 / 批次号 / 产地货主 / 检测项目 / 结果 / 结论 */
  batchColumn?: boolean
}>()

const columns = computed(() => {
  if (props.marketColumn) return ['检测日期', '市场', '检测项目', '检测单位', '检测人员', '结论']
  if (props.batchColumn) return ['检测日期', '批次号', '产地/货主', '检测项目', '结果', '结论']
  return ['检测日期', '检测编号', '检测结果', '检测类型', '结论']
})
const aligns = computed<('left' | 'right')[]>(() =>
  props.marketColumn
    ? ['left', 'left', 'left', 'left', 'left', 'right']
    : props.batchColumn
      ? ['left', 'left', 'left', 'left', 'left', 'right']
      : ['left', 'left', 'left', 'left', 'right'],
)
const wrapperClass = computed(() => {
  if (props.marketColumn) return 'cp-rec cp-rec-mkt'
  if (props.batchColumn) return 'cp-rec cp-rec-batch'
  return 'cp-rec cp-rec-det'
})
const cellCount = computed(() => (props.marketColumn || props.batchColumn ? 6 : 5))

/** 行高上下限：少数据时均分并补空行，多数据时表体内滚动 */
const MIN_ROW = 26
const MAX_ROW = 40

const host = ref<HTMLElement>()
const wrapHeight = ref(0)
let observer: ResizeObserver | undefined

const overflow = computed(() => wrapHeight.value > 0 && props.records.length * MIN_ROW > wrapHeight.value)

const totalRows = computed(() => {
  if (overflow.value) return props.records.length
  return Math.max(props.records.length, Math.ceil(wrapHeight.value / MAX_ROW))
})

/** 跑马灯时长按行数线性换算，保证不同数据量下的滚动速度一致（约每行 0.9s） */
const scrollDuration = computed(() => `${Math.max(26, Math.round(props.records.length * 0.9))}s`)

const displayRows = computed(() => {
  // 超过一屏时走跑马灯：数据复制一份首尾衔接；不足一屏保持静态并补空行铺满
  if (overflow.value) {
    return [...props.records, ...props.records].map(record => record as RecordRow)
  }
  const rows = props.records.map(record => record as RecordRow | null)
  const blanks = Math.max(0, totalRows.value - rows.length)
  return [...rows, ...Array.from({ length: blanks }, () => null)]
})

function measure(el: HTMLElement) {
  const height = el.clientHeight
  if (height > 0 && height !== wrapHeight.value) wrapHeight.value = height
}

onMounted(() => {
  nextTick(() => {
    const el = host.value?.querySelector<HTMLElement>('.cp-flowwrap')
    if (!el) return
    measure(el)
    // 页签尺寸变化或重新显示时重新计算行数与滚动状态
    observer = new ResizeObserver(() => measure(el))
    observer.observe(el)
  })
})

onBeforeUnmount(() => observer?.disconnect())
</script>

<style scoped>
.cp-rec-fill {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
}
.cp-rec-fill > :deep(*) {
  flex: 1 1 auto;
  height: 100%;
  min-height: 0;
}
.cp-rec-fill :deep(.cp-flow-fill .cp-flowrow) {
  min-height: 26px;
}
.cp-rec-fill :deep(.cp-flow-tall .cp-flowrow) {
  min-height: 26px;
}
/* 跑马灯：表头固定在顶部，仅表体参与 cpFlow 循环滚动 */
.cp-rec-fill :deep(.cp-flow-tall) {
  flex: 1 1 0;
  height: auto;
  min-height: 0;
}
.cp-rec-fill :deep(.cp-flow-tall .cp-flow) {
  animation-duration: var(--cp-flow-dur, 26s);
}
.cp-rec-fill :deep(.cp-flow-tall .cp-flowhead) {
  flex: 0 0 auto;
  position: relative;
  z-index: 1;
}
.cp-rec-fill :deep(.cp-flow-tall .cp-flowwrap) {
  flex: 1 1 0;
  min-height: 0;
}
/* 六列表格：406px 宽内压紧列宽与字号，检测单位/检测人员允许换行，保证内容不被省略号裁掉 */
.cp-rec-fill :deep(.cp-rec-mkt) {
  --flow-cols: 79px 46px 1fr 100px 60px 33px;
}
.cp-rec-fill :deep(.cp-rec-mkt .cp-flowhead),
.cp-rec-fill :deep(.cp-rec-mkt .cp-flowrow) {
  font-size: 12.5px;
  column-gap: 3px;
}
.cp-rec-fill :deep(.cp-rec-mkt .cp-flowhead) {
  padding: 2px 4px;
}
.cp-rec-fill :deep(.cp-rec-mkt .cp-flowrow) {
  padding: 0 4px;
}
.cp-rec-fill :deep(.cp-rec-mkt .cp-flowrow .unit),
.cp-rec-fill :deep(.cp-rec-mkt .cp-flowrow .person) {
  overflow: visible;
  white-space: normal;
  overflow-wrap: anywhere;
  line-height: 15px;
}
/* 六列：检测日期 / 批次号 / 产地货主 / 检测项目 / 结果 / 结论 */
.cp-rec-fill :deep(.cp-rec-batch) {
  --flow-cols: 78px 80px 86px 56px 44px 42px;
}
.cp-rec-fill :deep(.cp-rec-batch .cp-flowhead),
.cp-rec-fill :deep(.cp-rec-batch .cp-flowrow) {
  column-gap: 2px;
  font-size: 12px;
}
.cp-rec-fill :deep(.cp-rec-batch .cp-flowhead) {
  padding: 2px 3px;
}
.cp-rec-fill :deep(.cp-rec-batch .cp-flowrow) {
  padding: 0 3px;
}
.cp-rec-fill :deep(.cp-rec-batch .cp-flowrow .origin) {
  min-width: 0;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}
/* 五列：检测日期 / 检测编号 / 检测结果 / 检测类型 / 结论 */
.cp-rec-fill :deep(.cp-rec-det) {
  --flow-cols: 86px 108px 66px 68px 51px;
}
.cp-rec-fill :deep(.cp-rec-det .cp-flowhead),
.cp-rec-fill :deep(.cp-rec-det .cp-flowrow) {
  column-gap: 3px;
}
.cp-rec-fill :deep(.cp-rec-det .cp-flowhead) {
  padding: 2px 4px;
}
.cp-rec-fill :deep(.cp-rec-det .cp-flowrow) {
  padding: 0 4px;
}
.cp-rec-fill :deep(.cp-rec-det .cp-flowrow .bad) {
  color: var(--red);
}
</style>
