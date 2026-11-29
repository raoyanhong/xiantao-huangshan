<template>
  <div class="farm-rank">
    <div class="farm-rank-hd">
      <span>乡镇养殖</span><em>面积</em><span>排序 TOP5</span>
    </div>
    <div class="farm-rank-list">
      <div v-for="(row, index) in ROWS" :key="row.name" class="farm-rank-row">
        <div class="farm-rank-line">
          <span class="farm-rank-tag" :class="`t${index + 1}`">TOP{{ index + 1 }}</span>
          <b class="farm-rank-name">{{ row.name }}</b>
          <span class="farm-rank-value">{{ row.value }}<small>万亩</small></span>
        </div>
        <div class="farm-rank-bar"><i :style="{ width: `${(row.value / ROWS[0]!.value) * 100}%` }" /></div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
/** 原型展示口径：乡镇养殖面积（万亩），与地图面积标注同源演示值 */
const ROWS = [
  { name: '张沟镇', value: 5.6 },
  { name: '郭河镇', value: 3.25 },
  { name: '西流河镇', value: 2.16 },
  { name: '剅河镇', value: 1.8 },
  { name: '杨林尾镇', value: 1.03 },
]
</script>

<style scoped>
.farm-rank {
  box-sizing: border-box;
  padding: 8px 12px 12px;
  border: 1px solid #bfe0f7;
  border-radius: 6px;
  background: linear-gradient(180deg, #ffffffeb, #eaf6ffd9);
  box-shadow: inset 0 -2px 0 #bfe0f7;
}
.farm-rank-hd {
  display: flex;
  align-items: baseline;
  gap: 5px;
  margin-bottom: 10px;
  font-size: 18px;
  font-weight: 700;
  color: #164387;
}
.farm-rank-hd::before {
  content: '';
  flex: none;
  align-self: center;
  width: 5px;
  height: 20px;
  margin-right: 3px;
  border-radius: 2px;
  background: #2371f7;
}
.farm-rank-hd em {
  font-style: normal;
  color: #2371f7;
  text-decoration: underline;
  text-underline-offset: 3px;
}
.farm-rank-hd span:last-child {
  font-size: 18px;
  font-weight: 700;
  color: #164387;
}
.farm-rank-row + .farm-rank-row {
  margin-top: 8px;
}
.farm-rank-line {
  display: flex;
  align-items: center;
  gap: 10px;
  line-height: 22px;
}
.farm-rank-tag {
  flex: none;
  min-width: 46px;
  padding: 0 4px;
  border-radius: 3px;
  font-size: 16px;
  font-weight: 700;
  color: #fff;
  line-height: 22px;
  text-align: center;
}
.farm-rank-tag.t1 { background: #ff4f52; }
.farm-rank-tag.t2 { background: #ffc000; color: #164387; }
.farm-rank-tag.t3 { background: #00c1c1; }
.farm-rank-tag.t4 { background: #2371f7; }
.farm-rank-tag.t5 { background: #2371f7; }
.farm-rank-name {
  flex: 1;
  min-width: 0;
  font-size: 16px;
  font-weight: 400;
  color: #164387;
}
.farm-rank-value {
  flex: none;
  font-size: 22px;
  font-weight: 700;
  color: #2371f7;
}
.farm-rank-value small {
  margin-left: 4px;
  font-size: 16px;
  font-weight: 400;
  color: #4b83b4;
}
.farm-rank-bar {
  height: 8px;
  margin-top: 4px;
  border-radius: 4px;
  background: #cfe6fa;
  overflow: hidden;
}
.farm-rank-bar i {
  display: block;
  height: 100%;
  border-radius: 4px;
  background: linear-gradient(90deg, #2e9bf0, #1264cf);
}
body.dark .farm-rank {
  background: #0d3a6bba;
  border-color: #1b5a93;
  box-shadow: none;
}
body.dark .farm-rank-hd,
body.dark .farm-rank-hd span:last-child,
body.dark .farm-rank-name {
  color: #d8ecff;
}
body.dark .farm-rank-value small { color: #8fbee4; }
body.dark .farm-rank-bar { background: #174b7d; }
</style>
