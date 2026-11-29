<template>
  <el-dialog
    v-model="visible"
    class="xt-dialog wqdetail-dialog"
    width="1120px"
    append-to="#stage"
    align-center
    :lock-scroll="false"
    :z-index="90"
    :show-close="false"
    modal-class="xt-mask"
    aria-label="水质监测点详情"
  >
    <template #header>
      <div class="wqd-head">
        <span class="wqd-dia" />
        <div class="wqd-txt">
          <h2>水质监测点详情</h2>
        </div>
        <button class="wqd-close" type="button" aria-label="关闭" @click="closeDialog">✕</button>
      </div>
    </template>

    <div class="wqd-body">
      <div class="wqd-banner">
        <span>设备编号 <b>{{ device.id }}</b></span>
        <span v-if="exceededText" class="wqd-bad">超限：{{ exceededText }}</span>
      </div>

      <div class="wqd-metrics">
        <div v-for="metric in WATER_METRICS" :key="metric.key" class="wqd-metric">
          <span>{{ metric.label }}</span>
          <b :class="{ none: device[metric.key] == null }">{{ metricText(metric) }}</b>
          <i>{{ standardText(metric) }}</i>
        </div>
      </div>

      <div class="wqd-hist">
        <div class="wqd-hist-hd">
          <b>历史数据</b>
          <div class="wqd-views">
            <button type="button" :class="{ on: view === 'chart' }" @click="view = 'chart'">数据图</button>
            <button type="button" :class="{ on: view === 'table' }" @click="view = 'table'">数据表</button>
          </div>
        </div>

        <div class="wqd-range">
          <el-date-picker
            v-model="rangeStart"
            type="datetime"
            size="small"
            format="MM-DD HH:mm"
            :clearable="false"
            class="wqd-dp"
          />
          <span>至</span>
          <el-date-picker
            v-model="rangeEnd"
            type="datetime"
            size="small"
            format="MM-DD HH:mm"
            :clearable="false"
            class="wqd-dp"
          />
          <button class="wqd-search" type="button" :disabled="historyLoading" @click="search">
            搜索数据
          </button>
        </div>
        <div v-if="rangeError" class="wqd-range-error">{{ rangeError }}</div>

        <div class="wqd-hist-body">
          <div v-if="historyLoading" class="wqd-placeholder">历史数据加载中…</div>
          <div v-else-if="historyError" class="wqd-placeholder">
            {{ historyError }}
            <button type="button" @click="search">重试</button>
          </div>
          <div v-else-if="!series.length" class="wqd-placeholder">该时段暂无历史数据</div>
          <WaterQualityChart
            v-else-if="view === 'chart'"
            :series="series"
            :metric="activeMetric"
            @select="activeMetric = $event"
          />
          <DataTable
            v-else
            v-model:page="page"
            :columns="columns"
            :rows="tableRows"
            :page-size="PAGE_SIZE"
            :total="tableRows.length"
            :height="'100%'"
            row-key="key"
            unit="条"
            fill
          />
        </div>
      </div>
    </div>
  </el-dialog>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { getIotWaterQualityHistory, type WaterQualityHistoryResult } from '@/api/iot-water-quality';
import DataTable from '@/components/data-widgets/DataTable.vue';
import type { DataTableColumn } from '@/components/data-widgets/data-table';
import { useEscapeClose } from '@/composables/useEscapeClose';
import WaterQualityChart from './WaterQualityChart.vue';
import {
  WATER_METRICS,
  type WaterMetricKey,
  type WaterMetricStandard,
  type WaterQualityDevice,
} from '../types';

const props = defineProps<{
  open: boolean;
  device: WaterQualityDevice;
}>();

const emit = defineEmits<{ close: [] }>();

const visible = computed({
  get: () => props.open,
  set: value => {
    if (!value) emit('close');
  },
});

function closeDialog(): void {
  visible.value = false;
}

useEscapeClose(visible, () => emit('close'));

const exceededText = computed(() => props.device.exceededIndicators
  .map(key => WATER_METRICS.find(metric => metric.key === key)?.label || key)
  .join('、'));

const timeFormatter = new Intl.DateTimeFormat('zh-CN', {
  timeZone: 'Asia/Shanghai',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
});

function formatRowTime(ms: number): string {
  const parts = timeFormatter.formatToParts(new Date(ms));
  const value = (type: string) => parts.find(part => part.type === type)?.value ?? '00';
  return `${value('month')}-${value('day')} ${value('hour')}:${value('minute')}`;
}

function metricText(metric: WaterMetricStandard): string {
  const value = props.device[metric.key];
  return value == null ? '—' : value.toFixed(metric.digits);
}

function standardText(metric: WaterMetricStandard): string {
  const unit = metric.unit ? ` ${metric.unit}` : '';
  if (metric.min !== undefined && metric.max !== undefined) return `${metric.min}~${metric.max}${unit}`;
  if (metric.min !== undefined) return `≥${metric.min}${unit}`;
  if (metric.max !== undefined) return `≤${metric.max}${unit}`;
  return '—';
}

const view = ref<'chart' | 'table'>('chart');
const activeMetric = ref<WaterMetricKey>('dissolvedOxygen');
const rangeStart = ref<Date | null>(new Date(Date.now() - 24 * 60 * 60 * 1000));
const rangeEnd = ref<Date | null>(new Date());
const history = ref<WaterQualityHistoryResult | null>(null);
const historyLoading = ref(false);
const historyError = ref('');
const rangeError = ref('');
const PAGE_SIZE = 12;
const page = ref(1);

const series = computed(() => history.value?.series.filter(item => item.points.length) ?? []);

interface TableRow {
  key: string;
  time: string;
  ph: number | null;
  dissolvedOxygen: number | null;
  waterTemperature: number | null;
  ammoniaNitrogen: number | null;
}

/** 共同时刻合并为一行；不同上报时间保留独立行，不用近邻时间拼批 */
const tableRows = computed<TableRow[]>(() => {
  const rows = new Map<number, TableRow>();
  for (const item of history.value?.items ?? []) {
    if (item.sourceTimeMs === null || !WATER_METRICS.some(metric => metric.key === item.identifier)) continue;
    const row = rows.get(item.sourceTimeMs) ?? {
      key: String(item.sourceTimeMs),
      time: formatRowTime(item.sourceTimeMs),
      ph: null,
      dissolvedOxygen: null,
      waterTemperature: null,
      ammoniaNitrogen: null,
    };
    row[item.identifier as WaterMetricKey] = item.value;
    rows.set(item.sourceTimeMs, row);
  }
  return [...rows.entries()]
    .sort((a, b) => b[0] - a[0])
    .map(([, row]) => row);
});

/** 时间列略收窄，数值列统一居中，避免每行数据挤在单元格右侧、与表头不对位 */
const columns: DataTableColumn[] = [
  { prop: 'time', label: '时间', cellStyle: 'time', align: 'center', minWidth: 108 },
  ...WATER_METRICS.map(metric => ({
    prop: metric.key,
    label: metric.label,
    cellStyle: 'num' as const,
    align: 'center' as const,
    formatter: (value: unknown) => value == null ? '—' : Number(value).toFixed(metric.digits),
  })),
];

function resetRange(): void {
  const now = new Date();
  rangeEnd.value = now;
  rangeStart.value = new Date(now.getTime() - 24 * 60 * 60 * 1000);
}

let historySeq = 0;
async function loadHistory(): Promise<void> {
  const from = rangeStart.value;
  const to = rangeEnd.value;
  if (!(from instanceof Date) || !(to instanceof Date)) {
    rangeError.value = '请选择完整的开始与结束时间';
    return;
  }
  if (to.getTime() <= from.getTime()) {
    rangeError.value = '结束时间需晚于开始时间';
    return;
  }
  if (to.getTime() - from.getTime() > 31 * 24 * 60 * 60 * 1000) {
    rangeError.value = '查询范围最长支持 31 天';
    return;
  }
  rangeError.value = '';
  const seq = ++historySeq;
  historyLoading.value = true;
  historyError.value = '';
  try {
    const result = await getIotWaterQualityHistory(
      props.device.key,
      from.getTime(),
      to.getTime(),
    );
    if (seq !== historySeq) return;
    history.value = result;
    page.value = 1;
  } catch (error) {
    if (seq !== historySeq) return;
    history.value = null;
    historyError.value = error instanceof Error ? error.message : '历史数据加载失败';
  } finally {
    if (seq === historySeq) historyLoading.value = false;
  }
}

function search(): void {
  void loadHistory();
}

watch(
  () => props.open,
  open => {
    if (!open) {
      historySeq += 1;
      history.value = null;
      historyError.value = '';
      return;
    }
    resetRange();
    view.value = 'chart';
    activeMetric.value = 'dissolvedOxygen';
    void loadHistory();
  },
  { immediate: true },
);

watch(() => props.device.key, () => {
  if (props.open) {
    resetRange();
    void loadHistory();
  }
});
</script>

<style>
.wqdetail-dialog {
  width: 1120px;
  height: 760px;
  max-height: 860px;
  display: flex;
  flex-direction: column;
  padding-bottom: 14px;
  border: 1px solid var(--line);
  border-radius: 18px;
  background: var(--panel);
  box-shadow: 0 24px 60px #041a3359;
  overflow: hidden;
}
/* el-dialog 默认 body 不参与 flex，必须显式撑开，否则内部图表容器高度为 0 */
.wqdetail-dialog .el-dialog__header { flex: none; }
.wqdetail-dialog .el-dialog__body {
  flex: 1 1 auto;
  min-height: 0;
  padding: 0;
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
.wqd-body {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 12px 18px 4px;
  overflow: hidden;
}
.wqd-banner {
  flex: none;
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 14px;
  font-size: 12.5px;
  color: var(--sub);
}
.wqd-banner b {
  color: var(--brand);
  font-family: Bebas, "Microsoft YaHei", sans-serif;
  font-size: 15px;
  font-weight: 400;
}
.wqd-bad { color: #d93b30; }
.wqd-metrics {
  flex: none;
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 6px;
}
.wqd-metric {
  box-sizing: border-box;
  min-width: 0;
  padding: 4px 6px;
  text-align: center;
  border: 1px solid #8fc7e866;
  border-radius: 6px;
  background: color-mix(in srgb, var(--edge) 88%, transparent);
}
.wqd-metric span {
  display: block;
  font-size: 12px;
  line-height: 16px;
  color: var(--sub);
}
.wqd-metric b {
  display: block;
  font-family: Bebas, "Microsoft YaHei", sans-serif;
  font-size: 26px;
  line-height: 28px;
  color: var(--brand);
}
.wqd-metric b.none { color: var(--gray); }
.wqd-metric i {
  display: block;
  font-style: normal;
  font-size: 10.5px;
  line-height: 14px;
  color: var(--gray);
}
.wqd-hist {
  flex: 1 1 auto;
  min-height: 0;
  display: flex;
  flex-direction: column;
}
.wqd-hist-hd {
  flex: none;
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
  color: var(--brand);
}
.wqd-views {
  display: flex;
  gap: 3px;
  margin-left: auto;
}
.wqd-views button,
.wqd-search {
  border: 1px solid #8fc7e8;
  border-radius: 4px;
  background: #ffffffcc;
  padding: 0 9px;
  font-family: inherit;
  font-size: 11.5px;
  line-height: 21px;
  color: var(--brand);
  cursor: pointer;
}
.wqd-views button.on {
  border-color: #0a4f8a;
  background: linear-gradient(#2e86d8, #0a4f8a);
  color: #ffffff;
}
.wqd-search {
  box-sizing: border-box;
  height: 30px;
  line-height: 28px;
}
.wqd-search:disabled { opacity: 0.45; cursor: not-allowed; }
.wqd-range {
  flex: none;
  display: flex;
  align-items: center;
  gap: 5px;
  height: 30px;
  margin-top: 3px;
}
.wqd-range > span { font-size: 11px; color: var(--sub); }
.wqd-range .wqd-dp { flex: 1 1 0; min-width: 0; width: auto; height: 30px; }
.wqd-range .wqd-dp .el-input__wrapper { height: 30px; padding: 0 4px; }
.wqd-range .wqd-dp .el-input__inner { height: 28px; line-height: 28px; font-size: 12px; }
.wqd-range-error { flex: none; font-size: 11px; line-height: 15px; color: #d93b30; }
.wqd-hist-body { flex: 1 1 auto; min-height: 0; margin-top: 4px; overflow: hidden; }
.wqd-placeholder {
  padding: 24px 0;
  text-align: center;
  font-size: 12px;
  color: var(--sub);
  border: 1px dashed #8fc7e8aa;
  border-radius: 6px;
}
.wqd-placeholder button {
  margin-left: 6px;
  border: 1px solid #2e86d8;
  border-radius: 3px;
  background: #eaf6ff;
  padding: 0 7px;
  font-family: inherit;
  font-size: 11px;
  line-height: 17px;
  color: var(--brand);
  cursor: pointer;
}
/* 数据表与分页统一由公共 DataTable 承载，本弹框只保留指标卡与图表样式 */
/* 抵消 DataTable 默认 18px 外边距，让表格与上方日期/搜索行同宽 */
.wqdetail-dialog .xt-table-box { margin: 0 !important; }
body.dark .wqd-metric { background: #0a2a52aa; border-color: #1b5a93; }
body.dark .wqd-views button,
body.dark .wqd-search { background: #0a2a52cc; border-color: #1b5a93; color: #bfe7ff; }
body.dark .wqd-views button.on { background: linear-gradient(#2e86d8, #0a4f8a); color: #fff; }
</style>
