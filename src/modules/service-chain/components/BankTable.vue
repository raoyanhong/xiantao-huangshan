<template>
  <div class="cp-bank-static">
    <div class="cp-bank-row is-head">
      <span>企业名称</span><span>客户值</span><span>笔数</span><span>总数(万元)</span>
    </div>
    <div v-for="bank in banks" :key="bank.name" class="cp-bank-row">
      <span class="nm">{{ bank.name }}</span>
      <span class="v-blue">{{ bank.customerValue }}</span>
      <span class="v-green">{{ bank.count }}</span>
      <span class="v-orange">{{ bank.total.toLocaleString('zh-CN') }}</span>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { BankLoan } from '../types'

defineProps<{ banks: BankLoan[] }>()
</script>

<style scoped>
.cp-bank-static {
  display: flex;
  flex-direction: column;
  gap: 3px;
  flex: none;
}
.cp-bank-row {
  display: grid;
  grid-template-columns: minmax(0, 1.6fr) minmax(0, 0.7fr) minmax(0, 0.7fr) minmax(0, 1fr);
  align-items: center;
  min-width: 0;
  padding: 4px 6px;
  border: 1px solid #d8eaf8;
  border-radius: 4px;
  background: linear-gradient(180deg, #fff, #f1f9ff);
  font-size: 16px;
  line-height: 22px;
  color: var(--ink);
}
.cp-bank-row.is-head {
  background: linear-gradient(180deg, #d8ecff, #c6e1f8);
  color: var(--brand);
  font-weight: 700;
}
.cp-bank-row span {
  min-width: 0;
  text-align: center;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.cp-bank-row .nm {
  text-align: left;
}
.cp-bank-row .v-blue {
  font-family: Bebas, "Microsoft YaHei", sans-serif;
  font-size: 22px;
  color: #1a6fb5;
}
.cp-bank-row .v-green {
  font-family: Bebas, "Microsoft YaHei", sans-serif;
  font-size: 22px;
  color: var(--green);
}
.cp-bank-row .v-orange {
  font-family: Bebas, "Microsoft YaHei", sans-serif;
  font-size: 22px;
  color: #d98200;
}
body.dark .cp-bank-row {
  background: linear-gradient(180deg, #0e3562, #0a2a52);
  border-color: #1b5a93;
  color: #d8ecff;
}
body.dark .cp-bank-row.is-head {
  background: linear-gradient(180deg, #17436f, #0e3562);
}
</style>
