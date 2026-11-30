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
        :data-proc-locate="index"
        :title="`${company.name} · ${company.town}`"
        @click="emit('select', company, index)"
      >
        <span class="no">{{ index + 1 }}</span>
        <span class="nm" :title="company.name">{{ company.name }}</span>
        <span class="tw">{{ townLabel(company.town) }}</span>
        <span class="pd" :title="company.products">{{ company.products.split(' · ')[0] }}</span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { ProcessCompany } from '../types'

defineProps<{
  companies: ProcessCompany[]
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
/* 与种苗繁育「繁育主力方阵」表格同一视觉：蓝框 + 无底色表头 + 渐变浅蓝数据区 + 深蓝字 */
.cp-proc {
  border: 1px solid #8DCEFF;
  border-radius: 4px;
  overflow: hidden;
}
.cp-th {
  flex: none;
  padding: 10px;
  font-weight: 700;
  font-size: 18px;
  line-height: 24px;
  color: #164387;
  white-space: nowrap;
}
.cp-proclist {
  display: flex;
  flex-direction: column;
  overflow-y: auto;
  background: linear-gradient(91.86deg, rgba(254, 254, 255, 0.88) -10.11%, rgba(220, 238, 255, 0.78) 107.13%);
  scrollbar-width: thin;
  scrollbar-color: #8FC7E855 transparent;
}
.cp-proclist::-webkit-scrollbar {
  width: 4px;
}
.cp-proclist::-webkit-scrollbar-thumb {
  background: #8FC7E855;
  border-radius: 2px;
}
.cp-proclist .cp-tr {
  /* 数据行均分列表剩余高度，空间不足时保留行高并滚动。 */
  flex: 1 0 46px;
  line-height: 24px;
  padding: 10px;
  border-bottom: 1px solid #EAF6FF;
  color: #164387;
}
.cp-proclist .cp-tr span {
  font-size: 18px;
  font-weight: 400;
  text-align: left;
}
.cp-tr .tw,
.cp-tr .pd {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
/* 选中态沿用设计稿：不做底色或左侧色条，仅保留交互选中行为 */
</style>

<style>
/* 深色主题：与种苗繁育表格同一层级，无斑马纹 / 选中底色 */
body.dark #chain-panel-left .cp-th {
  background: linear-gradient(90deg, #0D3A6B, #123F6E);
  border-bottom-color: #2F7FC2;
  color: #D8ECFF;
}
body.dark #chain-panel-left .cp-proc {
  border-color: #1B5A93;
}
body.dark #chain-panel-left .cp-proclist {
  background: linear-gradient(91.86deg, #0B2E57dd, #082646cc);
}
body.dark #chain-panel-left .cp-tr,
body.dark #chain-panel-left .cp-tr.no,
body.dark #chain-panel-left .cp-tr .no,
body.dark #chain-panel-left .cp-tr .nm,
body.dark #chain-panel-left .cp-tr .tw,
body.dark #chain-panel-left .cp-tr .pd {
  color: #D8ECFF;
}
</style>
