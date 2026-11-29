<template>
  <div :class="[wrapperClass, { 'cp-flow-fill': fill, 'cp-flow-tall': tall, 'cp-flow-scroll': scroll }]">
    <div class="cp-flowhead">
      <span v-for="(column, index) in columns" :key="column" :class="alignClass(index)">{{ column }}</span>
    </div>
    <div class="cp-flowwrap">
      <div class="cp-flow">
        <slot />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
const props = defineProps<{
  columns: string[]
  /** 表格样式域：cp-exp / cp-rec / cp-trace / cp-water */
  wrapperClass: string
  /** 列宽模板：表头与表体共用同一份，避免两侧各自自适应 */
  cols?: string
  /** 与列一一对应的对齐方式，保证表头与数值单元格同向 */
  aligns?: ('left' | 'right' | 'center')[]
  /** 静态铺满：取消跑马灯与重复行，由使用方控制单份数据与行高 */
  fill?: boolean
  /** 跑马灯铺满：保留滚动动画，仅把可视区撑满容器 */
  tall?: boolean
  /** 定高滚动：保留自然行高，超出表体时在表体内滚动 */
  scroll?: boolean
}>()

function alignClass(index: number) {
  const align = props.aligns?.[index]
  return align === 'right' ? 'al-r' : align === 'center' ? 'al-c' : ''
}
</script>
