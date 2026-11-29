<template>
  <el-dialog
    v-model="visible"
    class="xt-dialog wqd-dialog"
    width="1120px"
    append-to="#stage"
    align-center
    :lock-scroll="false"
    :z-index="80"
    :show-close="false"
    modal-class="xt-mask"
    aria-label="在线监测设备明细"
  >
    <template #header>
      <div class="wqd-head">
        <span class="wqd-dia" />
        <div class="wqd-txt">
          <h2 id="wqd-title">在线监测设备明细<em>物联水质 · 最新上报值</em></h2>
        </div>
        <button class="wqd-close" type="button" aria-label="关闭" @click="visible = false">✕</button>
      </div>
    </template>

    <DataTable
      v-model:page="page"
      :columns="columns"
      :rows="data.devices"
      :page-size="PAGE_SIZE"
      :total="data.devices.length"
      :height="'100%'"
      unit="台"
      fill
    />
  </el-dialog>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import DataTable from '@/components/data-widgets/DataTable.vue'
import type { DataTableColumn } from '@/components/data-widgets/data-table'
import { useEscapeClose } from '@/composables/useEscapeClose'
import type { WaterQualityData, WaterQualityDevice } from '../types'

const props = defineProps<{
  open: boolean
  data: WaterQualityData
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

function metric(value: number | null, digits: number) {
  return value == null ? '—' : value.toFixed(digits)
}

const PAGE_SIZE = 12
const page = ref(1)

/** 每次打开弹窗回到第一页 */
watch(() => props.open, open => {
  if (open) page.value = 1
})

function statusText(device: WaterQualityDevice) {
  if (!device.hasData) return '无数据'
  return device.sameSampleTime ? '同批次' : '非同批次'
}

function statusTone(device: WaterQualityDevice) {
  if (!device.hasData) return 'none' as const
  return device.sameSampleTime ? 'good' as const : 'mid' as const
}

const columns: DataTableColumn[] = [
  {
    prop: 'no', label: '序号', cellStyle: 'no',
    formatter: (_v, _r, i) => String((page.value - 1) * PAGE_SIZE + i + 1).padStart(2, '0'),
  },
  { prop: 'id', label: '设备编号', cellStyle: 'no' },
  { prop: 'ph', label: 'pH', cellStyle:'no', formatter: v => metric(v, 2) },
  { prop: 'dissolvedOxygen', label: '溶氧', cellStyle: 'no', formatter: v => metric(v, 1) },
  { prop: 'waterTemperature', label: '水温', cellStyle: 'no', formatter: v => metric(v, 1) },
  { prop: 'ammoniaNitrogen', label: '氨氮', cellStyle: 'no', formatter: v => metric(v, 2) },
  { prop: 'sampledAt', label: '最近上报', cellStyle: 'no', formatter: v => v || '—' },
  {
    prop: 'status', label: '数据状态',width: 150,align: 'center', cellStyle: 'status',
    formatter: (_v, r) => statusText(r), tone: r => statusTone(r),
  },
]
</script>

<style>
.wqd-dialog {
  width: 1120px;
  max-height: 820px;
  display: flex;
  flex-direction: column;
  padding-bottom: 14px;
  border: 1px solid var(--line);
  border-radius: 18px;
  background: var(--panel);
  box-shadow: 0 24px 60px #041a3359;
  overflow: hidden;
}
.wqd-head {
  flex: none;
  min-height: 60px;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 18px;
  background: var(--heading, linear-gradient(110deg, #ffffff, #e3f2fc));
  border-bottom: 1px solid var(--divider, var(--line));
}
.wqd-dia {
  width: 15px;
  height: 15px;
  flex: none;
  transform: rotate(45deg);
  border: 2px solid #fff;
  background: linear-gradient(135deg, #1685cf, #44b3ef);
  box-shadow: 0 0 0 1px var(--line);
}
.wqd-txt {
  flex: 1;
  min-width: 0;
}
.wqd-txt h2 {
  margin: 0;
  font-size: 24px;
  line-height: 32px;
  font-weight: 700;
  color: var(--brand);
  white-space: nowrap;
}
.wqd-txt h2 em {
  margin-left: 8px;
  font-style: normal;
  font-size: 15px;
  font-weight: 400;
  color: var(--sub);
}
.wqd-close {
  flex: none;
  width: 34px;
  height: 34px;
  border: 1px solid var(--line);
  border-radius: 8px;
  background: var(--tab);
  color: var(--brand);
  font-size: 17px;
  line-height: 1;
  cursor: pointer;
}
.wqd-close:hover {
  background: var(--selected);
  border-color: var(--brand);
  color: #fff;
}
/* 表格与分页已抽到 DataTable，弹窗内仅保留外层 flex 占位 */
.wqd-dialog > .xt-table-box {
  flex: 1;
  min-height: 0;
}
</style>
