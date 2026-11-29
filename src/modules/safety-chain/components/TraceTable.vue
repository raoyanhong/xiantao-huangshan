<template>
  <div class="cp-trace-fill">
    <FlowTable
      :columns="['交易时间', '生产者', '买家', '总量', '交易市场', '目的地']"
      :aligns="['left', 'left', 'left', 'right', 'left', 'right']"
      wrapper-class="cp-trace"
      fill
    >
      <div v-for="trace in traces" :key="`${trace.date}-${trace.producer}-${trace.buyer}`" class="cp-flowrow">
        <span class="dt2">{{ trace.date }}</span>
        <span>{{ trace.producer }}</span>
        <span>{{ trace.buyer }}</span>
        <span class="num">{{ trace.quantity }}</span>
        <span class="to">{{ trace.market }}</span>
        <span class="dt">{{ trace.destination }}</span>
      </div>
    </FlowTable>
  </div>
</template>

<script setup lang="ts">
import FlowTable from '@/components/data-widgets/FlowTable.vue'
import type { SafetyTrace } from '../types'

defineProps<{
  traces: SafetyTrace[]
}>()
</script>

<style scoped>
.cp-trace-fill {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
}
.cp-trace-fill > :deep(*) {
  flex: 1 1 auto;
  height: 100%;
  min-height: 0;
}
/* 固定行高，5 条数据自然显示，不补空行、不滚动 */
.cp-trace-fill :deep(.cp-flow-fill .cp-flowrow) {
  flex: 0 0 auto;
  height: 26px;
  min-height: 26px;
}
.cp-trace-fill :deep(.cp-flowwrap) {
  overflow: hidden;
}
</style>
