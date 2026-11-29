<template>
  <div class="cp-quote">
    <div class="cp-mkt-head">
      <span>序号</span>
      <span>{{ nameHeader }}</span>
      <span>本期价格</span>
      <span>环比 %</span>
    </div>
    <div class="cp-quote-body">
      <div v-for="(row, index) in rows" :key="row.name" class="cp-mkt">
        <span class="no">{{ index + 1 }}</span>
        <span class="nm" :title="row.name">{{ row.name }}</span>
        <span class="v">{{ row.value }}</span>
        <span class="chg" :class="row.tone">{{ row.change }}</span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
interface QuoteRow {
  name: string
  value: string
  change: string
  tone: 'up' | 'dn' | 'z'
}

defineProps<{
  /** 第二列表头：指数名称 / 交易市场 */
  nameHeader: string
  rows: QuoteRow[]
}>()
</script>

<style scoped>
.cp-quote {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
}
.cp-quote-body {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  min-height: 0;
}
.cp-quote-body .cp-mkt {
  flex: 1 1 0;
  min-height: 32px;
}
.cp-mkt-head span:nth-child(1) {
  text-align: center;
}
.cp-mkt-head span:nth-child(3),
.cp-mkt-head span:nth-child(4) {
  text-align: right;
}
.cp-mkt .nm {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
