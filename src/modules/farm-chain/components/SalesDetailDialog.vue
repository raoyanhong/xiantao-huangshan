<template>
  <GlassDialog
    :open="open"
    title="销售明细"
    dialog-class="sd-dialog"
    @close="emit('close')"
  >
    <div class="sd-toolbar">
      <h3 class="sd-subtitle">销售列表</h3>
      <div class="sd-periods" role="tablist" aria-label="销售年份">
        <button
          v-for="item in PERIODS"
          :key="item.k"
          type="button"
          role="tab"
          :aria-selected="period === item.k"
          :class="{ on: period === item.k }"
          @click="switchPeriod(item.k)"
        >
          {{ item.n }}
        </button>
      </div>
    </div>

    <GlassTable
      :columns="columns"
      :rows="result.list"
      :page="page"
      :total="total"
      :page-size="PAGE_SIZE"
      :loading="loading"
      row-key="id"
      @update:page="go"
    >
      <template #cell-id="{ value }">
        <span class="sd-code">{{ orderId(value) }}</span>
      </template>

      <template #cell-status="{ value }">
        <i class="sd-status" :class="statusClass(value)">{{ value }}</i>
      </template>

      <template #summary>
        <div class="sd-summary">
          <span class="sd-summary-label">本页合计 · {{ total }} 笔</span>
          <span class="sd-qty">{{ summary.quantity.toLocaleString('zh-CN') }}<i>斤</i></span>
          <span class="sd-amount">{{ money(summary.amount) }}<i>元</i></span>
        </div>
      </template>

      <template #count>
        第 <em>{{ page }}</em> / <em>{{ pageCount }}</em> 页 · 每页 <em>{{ PAGE_SIZE }}</em> 条
      </template>

      <template #empty>暂无销售订单</template>
    </GlassTable>
  </GlassDialog>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import GlassDialog from '@/components/common/GlassDialog.vue';
import GlassTable from '@/components/common/GlassTable.vue';
import type { GlassTableColumn } from '@/components/common/glass-table';
import { fetchFarmerSalesOrders } from '@/api/modules/farmer-detail';
import type {
  FarmerSalesOrderPage,
  FarmerSalesPeriod,
  FarmerSalesStatus,
} from '../mock/farmerProfile';

const props = defineProps<{
  open: boolean;
  farmerId: string;
  farmerName?: string;
}>();

const emit = defineEmits<{ close: [] }>();

const PERIODS: Array<{ k: FarmerSalesPeriod; n: string }> = [
  { k: 'year', n: '本年' },
  { k: 'prev', n: '往年' },
];

const PAGE_SIZE = 9;

const columns: GlassTableColumn[] = [
  { prop: 'id', label: '订单编号', width: 158, cellStyle: 'code' },
  { prop: 'date', label: '下单日期', width: 139, cellStyle: 'date' },
  { prop: 'customer', label: '客户名称', width: 92 },
  { prop: 'category', label: '品类', width: 106 },
  { prop: 'quantity', label: '数量(斤)', width: 66, cellStyle: 'num' },
  { prop: 'amount', label: '金额(元)', width: 111, cellStyle: 'amount' },
  { prop: 'status', label: '状态', width: 85, cellStyle: 'status' },
];

const period = ref<FarmerSalesPeriod>('year');
const page = ref(1);
const loading = ref(false);
const result = ref<FarmerSalesOrderPage>({
  list: [],
  total: 0,
  page: 1,
  pageSize: PAGE_SIZE,
  summary: { quantity: 0, amount: 0 },
});

const total = computed(() => result.value.total);
const summary = computed(() => result.value.summary);
const pageCount = computed(() => Math.max(1, Math.ceil(total.value / PAGE_SIZE)));

let loadSeq = 0;

async function load() {
  const seq = ++loadSeq;
  loading.value = true;
  try {
    const data = await fetchFarmerSalesOrders(props.farmerId, period.value, page.value, PAGE_SIZE);
    if (seq !== loadSeq) return;
    result.value = data;
    page.value = data.page;
  } finally {
    if (seq === loadSeq) loading.value = false;
  }
}

function switchPeriod(key: FarmerSalesPeriod) {
  if (period.value === key) return;
  period.value = key;
  page.value = 1;
}

function go(target: number) {
  const next = Math.min(Math.max(1, target), pageCount.value);
  if (next === page.value) return;
  page.value = next;
}

function money(value: number) {
  return value.toLocaleString('zh-CN');
}

function orderId(value: unknown) {
  return String(value ?? '')
    .replace(/\s+/g, '')
    .replace(/-/g, ' - ');
}

function statusClass(status: FarmerSalesStatus) {
  if (status === '已完成') return 'done';
  if (status === '已发货') return 'sent';
  return 'pending';
}

/** 每次打开回到本年第一页 */
watch(
  () => props.open,
  open => {
    if (!open) return;
    period.value = 'year';
    page.value = 1;
  },
);

watch([() => props.open, () => props.farmerId, period, page], ([open]) => {
  if (open) void load();
});
</script>

<style scoped>
.sd-toolbar {
  flex: none;
  min-height: 54px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.sd-subtitle {
  position: relative;
  margin: 0;
  padding-left: 14px;
  font-size: 16px;
  line-height: 22px;
  font-weight: 700;
  color: #164387;
}

.sd-subtitle::before {
  content: '';
  position: absolute;
  top: 3px;
  left: 0;
  width: 4px;
  height: 16px;
  border-radius: 2px;
  background: #2371f7;
}

.sd-periods {
  display: flex;
  gap: 4px;
}

.sd-periods button {
  min-width: 52px;
  height: 32px;
  padding: 0 8px;
  border: 1px solid rgba(143, 199, 232, 0.9);
  background: linear-gradient(180deg, #ffffff 0%, #dcefff 100%);
  font-family: inherit;
  font-size: 16px;
  font-weight: 700;
  color: #164387;
  cursor: pointer;
}

.sd-periods button:hover {
  color: #2471f7;
}

.sd-periods button.on {
  border-color: #2471f7;
  background: linear-gradient(180deg, #4a9af5 0%, #2471f7 100%);
  color: #fff;
  box-shadow: inset 0 -3px 0 #ffcf3f;
}

.sd-periods button:focus-visible {
  outline: 2px solid #2471f7;
  outline-offset: 2px;
}

.sd-code {
  font-family: Bebas, 'Microsoft YaHei', sans-serif;
  font-size: 16px;
  letter-spacing: 0.5px;
  color: #164387;
}

.sd-status {
  display: inline-block;
  padding: 0 6px;
  border: 1px solid currentColor;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.35);
  font-family: inherit;
  font-size: 16px;
  font-style: normal;
  line-height: 18px;
  white-space: nowrap;
}

.sd-status.done {
  color: #1fc45a;
}

.sd-status.sent {
  color: #2471f7;
}

.sd-status.pending {
  color: #ff7b00;
}

.sd-summary {
  display: grid;
  grid-template-columns: 158px 139px 92px 106px 66px 111px 85px;
  align-items: center;
  width: 100%;
  padding: 0;
}

.sd-summary-label {
  grid-column: 1 / 5;
  font-size: 16px;
  font-weight: 700;
  color: #164387;
}

.sd-qty {
  grid-column: 5;
  font-family: Bebas, 'Microsoft YaHei', sans-serif;
  font-size: 16px;
  font-weight: 700;
  color: #2471f7;
}

.sd-qty i,
.sd-amount i {
  margin-left: 4px;
  font-family: 'Microsoft YaHei', 'PingFang SC', sans-serif;
  font-size: 16px;
  font-style: normal;
  font-weight: 700;
  color: #164387;
}

.sd-amount {
  grid-column: 6;
  font-family: Bebas, 'Microsoft YaHei', sans-serif;
  font-size: 16px;
  font-weight: 700;
  color: #ff7b00;
}
</style>
