<template>
  <div class="cp-proc">
    <div class="cp-th">
      <span>序号</span><span>企业名称</span><span>所属乡镇</span><span>主营产品</span>
    </div>
    <div class="cp-proclist">
      <div
        v-for="(company, index) in companies"
        :key="company.id"
        class="cp-tr"
        :class="{ active: index === active }"
        :data-proc-locate="index"
        :title="`${company.name} · ${company.town}`"
        @click="emit('select', company, index)"
      >
        <span class="no">{{ index + 1 }}</span>
        <span class="nm">{{ company.name }}</span>
        <span class="tw">{{ townLabel(company.town) }}</span>
        <span class="pd">{{ company.products.split(' · ')[0] }}</span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { ProcessCompany } from '../types'

defineProps<{
  companies: ProcessCompany[]
  /** 当前详情对应的企业下标 */
  active?: number
}>()

const emit = defineEmits<{
  select: [company: ProcessCompany, index: number]
}>()

/** 园区全称收敛为简称，与原面板一致 */
function townLabel(town: string) {
  if (town === '仙桃高新技术产业园区') return '高新区'
  return town.replace(/^仙桃市/, '')
}
</script>

<style scoped>
/* 按设计原型还原：浅蓝表头 + 白底数据行 + 深蓝文字，列宽贴合原型 */
.cp-proc {
  border: 1px solid #bfe0f7;
  border-radius: 4px;
  overflow: hidden;
  background: #fff;
}
.cp-th,
.cp-tr {
  grid-template-columns: 28px minmax(0, 1fr) 68px 84px;
  gap: 2px;
  padding: 0 7px;
}
.cp-th {
  height: 28px;
  background: linear-gradient(180deg, #dceefa, #eaf6ff);
  border-bottom: 1px solid #a9d2ef;
  font-size: 13.5px;
  font-weight: 700;
  line-height: 28px;
  color: #164387;
}
.cp-tr {
  min-height: 28px;
  font-size: 13.5px;
  line-height: 18px;
  color: #164387;
  border-bottom: 1px solid #e6f2fb;
  background: #fff;
}
.cp-tr .no {
  font-family: "Microsoft YaHei";
  font-size: 13px;
  color: #5a9fd0;
}
.cp-tr .nm {
  color: #164387;
}
.cp-tr .tw,
.cp-tr .pd {
  color: #2a6fb5;
  font-size: 13px;
}

/* 选中态：与右侧详情当前企业保持一致 */
.cp-tr.active {
  background: linear-gradient(90deg, #dceefa, #eaf6ff);
  box-shadow: inset 3px 0 #2e86d8;
}
.cp-tr.active .nm {
  font-weight: 700;
  color: #12569e;
}
.cp-tr.active .no {
  color: #2e86d8;
  font-weight: 700;
}
</style>

<style>
body.dark .cp-proc .cp-tr.active {
  background: #0D3A6B;
  box-shadow: inset 3px 0 var(--teal);
}
body.dark .cp-proc .cp-tr.active .nm {
  color: #EAF7FF;
}
</style>
