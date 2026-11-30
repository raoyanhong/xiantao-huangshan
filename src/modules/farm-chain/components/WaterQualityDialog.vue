<template>
  <GlassDialog
    :open="open"
    title="在线监测设备明细"
    width="852px"
    height="598px"
    dialog-class="wq-device-dialog"
    :z-index="80"
    @close="emit('close')"
  >
    <template #header-extra>
      <span class="wqd-sub">物联水质 · 最新上报值</span>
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
    >
      <template #cell-status="{ row }">
        <i class="wqd-status" :class="statusTone(deviceOf(row))">
          {{ statusText(deviceOf(row)) }}
        </i>
      </template>
    </DataTable>
  </GlassDialog>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'
import GlassDialog from '@/components/common/GlassDialog.vue'
import DataTable from '@/components/data-widgets/DataTable.vue'
import type { DataTableColumn } from '@/components/data-widgets/data-table'
import type { WaterQualityData, WaterQualityDevice } from '../types'

const props = defineProps<{
  open: boolean
  data: WaterQualityData
}>()

const emit = defineEmits<{
  close: []
}>()

function metric(value: number | null, digits: number) {
  return value == null ? '—' : value.toFixed(digits)
}

const PAGE_SIZE = 12
const page = ref(1)

/** 每次打开弹窗回到第一页 */
watch(() => props.open, open => {
  if (open) page.value = 1
})

/** el-table 插槽把 row 推断为 DefaultRow，这里收口回设备类型 */
function deviceOf(row: unknown) {
  return row as WaterQualityDevice
}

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
/* 弹框外壳沿用 GlassDialog（与销售明细一致），仅保留表头副标题与表格贴边 */
.wq-device-dialog .wqd-sub {
  margin-left: auto;
  margin-right: 12px;
  font-size: 16px;
  line-height: 22px;
  color: #4b83b4;
  white-space: nowrap;
}
#stage .wq-device-dialog .xgd-close {
  margin-left: 0;
}
.wq-device-dialog .xt-table-box {
  margin: 0;
}
/* 数据状态：沿用销售明细的口袋标签样式 */
.wq-device-dialog .wqd-status {
  display: inline-block;
  padding: 2px 10px;
  border: 1px solid currentColor;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.35);
  font-size: 16px;
  font-style: normal;
  line-height: 18px;
  white-space: nowrap;
}
.wq-device-dialog .wqd-status.good {
  color: #1fc45a;
  background: #11ca1433;
}
.wq-device-dialog .wqd-status.mid {
  color: #ff7b00;
}
.wq-device-dialog .wqd-status.none {
  color: #8aa4bb;
}
</style>
