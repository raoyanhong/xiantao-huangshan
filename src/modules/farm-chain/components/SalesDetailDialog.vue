<template>
  <el-dialog
    v-model="visible"
    class="xt-dialog xt-detail-dialog"
    width="780px"
    append-to="#stage"
    align-center
    :lock-scroll="false"
    :z-index="90"
    :show-close="false"
    modal-class="xt-mask"
    aria-label="销售明细"
  >
    <template #header>
      <div class="dt-head">
        <span class="dt-dia" />
        <div class="dt-txt">
          <h2>销售明细<em>{{ farmerName ? `${farmerName} · 订单台账` : '订单台账' }}</em></h2>
        </div>
        <button class="dt-close" type="button" aria-label="关闭" @click="visible = false">✕</button>
      </div>
    </template>

    <div class="dt-bar">
      <div class="dt-tabs">
        <button
          v-for="item in PERIODS"
          :key="item.k"
          type="button"
          :class="{ on: period === item.k }"
          @click="switchPeriod(item.k)"
        >
          {{ item.n }}
        </button>
      </div>
      <span class="dt-hint">
        共 {{ total }} 笔 · {{ result.scope === 'page' ? '本页合计' : '合计' }} ¥{{ money(summary.amount) }}
      </span>
    </div>

    <div class="dt-table">
      <div class="dt-scroll">
        <div class="dt-thead sales-cols">
          <span>订单编号</span>
          <span>下单日期</span>
          <span>客户名称</span>
          <span>品类</span>
          <span class="r">数量（斤）</span>
          <span class="r">金额（元）</span>
          <span>状态</span>
        </div>

        <div v-if="loading" class="dt-empty">正在加载销售明细…</div>
        <div v-else-if="!result.list.length" class="dt-empty">暂无销售订单</div>
        <template v-else>
          <div v-for="order in result.list" :key="order.id" class="dt-row sales-cols">
            <span class="code">{{ order.id }}</span>
            <span class="date">{{ order.date }}</span>
            <span class="customer" :title="order.customer">{{ order.customer }}</span>
            <span class="category" :title="order.category">{{ order.category }}</span>
            <span class="r num">{{ order.quantity.toLocaleString('zh-CN') }}</span>
            <span class="r num">{{ money(order.amount) }}</span>
            <span><i class="st" :class="statusClass(order.status)">{{ order.status }}</i></span>
          </div>
        </template>
      </div>

      <div class="dt-total sales-cols">
        <span class="sum-label">{{ result.scope === 'page' ? '本页合计' : '合计' }} · {{ total }} 笔</span>
        <span class="r num">{{ summary.quantity.toLocaleString('zh-CN') }}</span>
        <span class="r num">{{ money(summary.amount) }}</span>
        <span class="sum-unit">元</span>
      </div>
    </div>

    <div class="dt-foot">
      <span class="dt-count">
        第 {{ page }} / {{ pageCount }} 页 · 每页 {{ PAGE_SIZE }} 条
      </span>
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
        <button
          type="button"
          aria-label="下一页"
          :disabled="page >= pageCount"
          @click="go(page + 1)"
        >
          ›
        </button>
      </div>
    </div>
  </el-dialog>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useEscapeClose } from '@/composables/useEscapeClose';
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

const visible = computed({
  get: () => props.open,
  set: value => {
    if (!value) emit('close');
  },
});

useEscapeClose(visible, () => emit('close'));

const PERIODS: Array<{ k: FarmerSalesPeriod; n: string }> = [
  { k: 'year', n: '本年' },
  { k: 'prev', n: '往年' },
];

const PAGE_SIZE = 9;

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

const pageNumbers = computed(() => {
  const count = pageCount.value;
  const span = 5;
  let start = Math.max(1, page.value - Math.floor(span / 2));
  const end = Math.min(count, start + span - 1);
  start = Math.max(1, end - span + 1);
  return Array.from({ length: end - start + 1 }, (_, i) => start + i);
});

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
.sales-cols {
  grid-template-columns: 98px 84px minmax(0, 1fr) 104px 68px 84px 58px;
}
.code {
  font-family: Bebas, 'Microsoft YaHei', sans-serif;
  font-size: 15px;
  letter-spacing: 0.4px;
  color: var(--brand);
}
.date {
  font-size: 13px;
  color: var(--sub);
}
.customer,
.category {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.num {
  font-family: Bebas, 'Microsoft YaHei', sans-serif;
  font-size: 15.5px;
  letter-spacing: 0.3px;
  color: var(--brand);
}
.st {
  display: inline-block;
  padding: 0 6px;
  border-radius: 8px;
  font-size: 12px;
  line-height: 17px;
  font-style: normal;
  white-space: nowrap;
}
.st.done {
  background: color-mix(in srgb, var(--green) 14%, transparent);
  color: var(--green);
}
.st.sent {
  background: color-mix(in srgb, var(--accent) 14%, transparent);
  color: var(--accent);
}
.st.pending {
  background: color-mix(in srgb, var(--orange) 16%, transparent);
  color: var(--orange);
}
.sum-label {
  grid-column: 1 / 4;
}
.sum-unit {
  font-size: 12px;
  font-weight: 400;
  color: var(--sub);
}
</style>

<!-- 表头去掉背景图，仅用纯色背景（非 scoped，保证 body.dark 生效） -->
<style>
.xt-detail-dialog .dt-thead.sales-cols {
  color: #3d6f9c;
  background: #e6f3fd;
  background-image: none;
}
body.dark .xt-detail-dialog .dt-thead.sales-cols {
  color: #d8ecff;
  background: #0f3a64;
  background-image: none;
}
</style>
