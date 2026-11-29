<template>
  <div class="cp-stats">
    <div class="cp-stats-chart">
      <BaseChart :option="option" :empty="empty" empty-text="暂无交易数据" />
    </div>
    <div v-if="sums.length" class="cp-stats-sums">
      <div v-for="sum in sums" :key="sum.label" class="cp-sum">
        <span>{{ sum.label }}</span>
        <b>{{ sum.value }}</b>
        <em v-if="sum.extra">{{ sum.extra }}</em>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { EChartsOption } from 'echarts'
import BaseChart from '@/components/charts/BaseChart.vue'
import type { TradeStat } from '../types'

const props = defineProps<{
  trade: TradeStat
  /** 上半年销量（吨），用于推算月均销量；缺失时不出图 */
  volumeTons: number
}>()

/** 上半年 6 个月均分销量，得到月均成交量（吨） */
const monthlyTons = computed(() => (props.volumeTons > 0 ? props.volumeTons / 6 : 0))

/** 月销售额（万元）= 月均价（元/斤）× 月销量（吨）× 2000 ÷ 10000 */
const amounts = computed(() => props.trade.labels.map((_, index) => {
  const price = props.trade.values[index]
  if (price == null || monthlyTons.value <= 0) return null
  return Math.round(price * monthlyTons.value * 0.2)
}))

const empty = computed(() => amounts.value.every(value => value == null))

const option = computed<EChartsOption>(() => {
  const labels = props.trade.labels
  const count = labels.length
  /** 原型只在横轴标四个等距月份，这里取首、1/3、2/3、末四个刻度 */
  const ticks = new Set<number>(
    count <= 4
      ? labels.map((_, index) => index)
      : [0, Math.round((count - 1) / 3), Math.round(((count - 1) * 2) / 3), count - 1],
  )

  return {
    grid: { left: 2, right: 2, top: 6, bottom: 2, containLabel: true },
    tooltip: {
      trigger: 'axis',
      formatter: (params: unknown) => {
        const list = params as Array<{ dataIndex: number }>
        const index = list?.[0]?.dataIndex ?? -1
        const amount = amounts.value[index]
        if (amount == null) return ''
        return `${props.trade.labels[index]}<br/>销售额 ${amount.toLocaleString('zh-CN')} 万元`
      },
    },
    xAxis: {
      type: 'category',
      data: labels,
      axisLine: { lineStyle: { color: 'var(--line)', opacity: 0.55 } },
      axisTick: { show: false },
      axisLabel: {
        interval: (index: number) => ticks.has(index),
        fontSize: 12.5,
        color: 'var(--sub)',
        margin: 3,
      },
    },
    yAxis: {
      type: 'value',
      splitNumber: 5,
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: { show: false },
      splitLine: { lineStyle: { color: 'var(--line)', opacity: 0.55, type: 'dashed' } },
    },
    series: [{
      type: 'line',
      data: amounts.value,
      /** 均价缺失的月份保持空档，不插值、不连线 */
      connectNulls: false,
      showSymbol: true,
      symbol: 'circle',
      symbolSize: 4,
      lineStyle: { width: 2, color: '#2E86D8' },
      itemStyle: { color: '#2E86D8', borderColor: '#EAF6FF', borderWidth: 1 },
    }],
  }
})

/** 最新一个有效月份，用于「本月 / 当日」口径 */
const latest = computed(() => {
  for (let index = amounts.value.length - 1; index >= 0; index -= 1) {
    const amount = amounts.value[index]
    if (amount != null) return { label: props.trade.labels[index]!, amount }
  }
  return null
})

/** 本年（自然年）累计 */
const year = computed(() => {
  const current = String(new Date().getFullYear())
  const rows = props.trade.labels
    .map((label, index) => ({ label, amount: amounts.value[index] }))
    .filter(row => row.label.startsWith(current) && row.amount != null)
  const amount = rows.reduce((sum, row) => sum + (row.amount ?? 0), 0)
  return { amount, months: rows.length }
})

const daysInLatestMonth = computed(() => {
  if (!latest.value) return 0
  const [yearPart, monthPart] = latest.value.label.split('-').map(Number)
  return new Date(yearPart, monthPart, 0).getDate()
})

/** 无日粒度数据，按最新月销售额与销量折算日均 */
const daily = computed(() => {
  if (!latest.value || daysInLatestMonth.value <= 0) return { amount: 0, orders: 0 }
  return {
    amount: Math.round(latest.value.amount / daysInLatestMonth.value),
    orders: Math.max(1, Math.round(monthlyTons.value / daysInLatestMonth.value)),
  }
})

/** 笔数按 1 吨/笔折算，量级与上半年销量 KPI 对齐，不另造系数 */
function ordersOf(tons: number): number {
  return Math.round(tons)
}

function money(value: number): string {
  return value.toLocaleString('zh-CN')
}

const sums = computed(() => {
  const totals = props.trade.totals
  if (totals) {
    return [
      { label: `${totals.monthLabel} 销售额`, value: `${money(totals.monthAmount)} 万元`, extra: '' },
      {
        label: '本年交易',
        value: `￥${money(totals.yearAmount)} 万元`,
        extra: `${money(totals.yearOrders)} 笔`,
      },
      {
        label: '当日交易',
        value: `￥${money(totals.dayAmount)} 万元`,
        extra: `${money(totals.dayOrders)} 笔`,
      },
    ]
  }
  if (!latest.value) return []
  return [
    { label: `${latest.value.label} 销售额`, value: `${money(latest.value.amount)} 万元`, extra: '' },
    {
      label: '本年交易',
      value: `￥${money(year.value.amount)} 万元`,
      extra: `${money(ordersOf(year.value.months * monthlyTons.value))} 笔`,
    },
    {
      label: '当日交易',
      value: `￥${money(daily.value.amount)} 万元`,
      extra: `${money(daily.value.orders)} 笔`,
    },
  ]
})
</script>

<style scoped>
.cp-stats {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
}
.cp-stats-chart {
  flex: 1 1 auto;
  min-height: 66px;
  border: 1px solid #8FC7E866;
  background: #EAF6FF66;
}
.cp-stats-chart > :deep(*) {
  width: 100%;
  height: 100%;
}
.cp-stats-sums {
  flex: none;
}
.cp-stats-sums .cp-sum {
  margin-top: 5px;
  justify-content: space-between;
}
:global(body.dark) .cp-stats-chart {
  border-color: #1B5A93;
  background: #0A2A5266;
}
</style>
