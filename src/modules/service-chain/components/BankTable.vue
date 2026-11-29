<template>
  <div class="cp-bank-static">
    <div class="cp-bank-row is-head">
      <span class="nm">企业名称</span><span>客户值</span><span>笔数</span><span>总数(万元)</span>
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
  flex: 1 1 0;
  min-height: 0;
  border-radius: 4px;
  overflow: hidden;
  border: 1px solid rgba(255, 255, 255, 0.72);
  background: linear-gradient(180deg, rgba(226, 242, 255, 0.35) 0%, rgba(240, 249, 255, 0.72) 100%);
}
.cp-bank-row {
  display: grid;
  grid-template-columns: 122px 74px 72px 1fr;
  align-items: center;
  flex: 1 1 0;
  min-width: 0;
  padding: 0 10px;
  border-bottom: 1px solid rgba(161, 208, 244, 0.32);
  background: rgba(255, 255, 255, 0.32);
  font-size: 16px;
  line-height: 22px;
  color: #164387;
}
.cp-bank-row:last-child {
  border-bottom: 0;
}
.cp-bank-row.is-head {
  flex: 0 0 40px;
  height: 40px;
  background: transparent;
  color: #164387;
  font-size: 16px;
  font-weight: 700;
  border-bottom: 1px solid rgba(161, 208, 244, 0.45);
}
.cp-bank-row span {
  min-width: 0;
  text-align: left;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.cp-bank-row .nm {
  font-weight: 400;
}
.cp-bank-row.is-head .nm {
  font-weight: 700;
}
.cp-bank-row .v-blue {
  font-family: Bebas, "Microsoft YaHei", sans-serif;
  font-size: 20px;
  color: #2371f7;
}
.cp-bank-row .v-green {
  font-family: Bebas, "Microsoft YaHei", sans-serif;
  font-size: 20px;
  color: #11ca14;
}
.cp-bank-row .v-orange {
  font-family: Bebas, "Microsoft YaHei", sans-serif;
  font-size: 20px;
  color: #ff9900;
}
body.dark .cp-bank-static {
  background: linear-gradient(180deg, #0e3562, #0a2a52);
  border-color: #1b5a93;
}
body.dark .cp-bank-row {
  background: rgba(10, 42, 82, 0.45);
  color: #d8ecff;
  border-bottom-color: rgba(45, 118, 186, 0.4);
}
body.dark .cp-bank-row.is-head {
  background: rgba(23, 67, 111, 0.65);
}
</style>
