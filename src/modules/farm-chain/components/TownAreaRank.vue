<template>
  <div class="farm-rank">
    <BlockTitle class="farm-rank-title">乡镇养殖 <em>面积</em> 排序 TOP5</BlockTitle>
    <div class="farm-rank-list">
      <div v-for="(row, index) in ROWS" :key="row.name" class="farm-rank-row">
        <div class="farm-rank-line">
          <span class="farm-rank-tag" :class="`t${index + 1}`">TOP{{ index + 1 }}</span>
          <b class="farm-rank-name">{{ row.name }}</b>
          <span class="farm-rank-value">{{ row.text }}<small>{{ row.unit }}</small></span>
        </div>
        <div class="farm-rank-bar"><i :style="{ width: `${(row.raw / (ROWS[0]?.raw || 1)) * 100}%` }" /></div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import BlockTitle from '@/components/panel/BlockTitle.vue'
import { HS_API_ENABLED, getMemberApplyStatsByDistrict } from '@/api/hs-api'

interface RankRow {
  name: string
  /** 排序与进度条统一用「亩」原值 */
  raw: number
  /** 展示数值与单位：≥1 万亩用万亩，否则用亩 */
  text: string
  unit: string
}

/** 接口不可用时的演示兜底 */
const FALLBACK_ROWS: RankRow[] = [
  { name: '张沟镇', raw: 56000, text: '5.60', unit: '万亩' },
  { name: '郭河镇', raw: 32500, text: '3.25', unit: '万亩' },
  { name: '西流河镇', raw: 21600, text: '2.16', unit: '万亩' },
  { name: '剅河镇', raw: 18000, text: '1.80', unit: '万亩' },
  { name: '杨林尾镇', raw: 10300, text: '1.03', unit: '万亩' },
]
const ROWS = ref<RankRow[]>(FALLBACK_ROWS)

/** 乡镇养殖面积 TOP5：取 member-applies/stats/by-district 的 totalArea（亩） */
onMounted(async () => {
  if (!HS_API_ENABLED) return
  try {
    const stats = await getMemberApplyStatsByDistrict({ includeUnassigned: false })
    const rows = stats
      .map(row => ({ name: row.areaName, raw: Number(row.totalArea) || 0 }))
      .filter(row => row.name && row.raw > 0)
      .sort((a, b) => b.raw - a.raw)
      .slice(0, 5)
      .map(row =>
        row.raw >= 10000
          ? { ...row, text: (row.raw / 10000).toFixed(2), unit: '万亩' }
          : { ...row, text: Math.round(row.raw).toString(), unit: '亩' },
      )
    if (rows.length) ROWS.value = rows
  } catch {
    // 保留演示兜底
  }
})
</script>

<style scoped>
.farm-rank {
  box-sizing: border-box;
  padding: 10px 12px 14px;
  border: 1px solid #d9ecfb;
  border-radius: 4px;
  background: linear-gradient(180deg, #ffffffd9, #e8f5ffb8);
  box-shadow: 0 2px 8px #2b7cc412;
}
.farm-rank-title {
  --panel-block-title-margin: 0 0 10px;
}
.farm-rank-title em {
  font-style: normal;
  color: #2371f7;
  text-decoration: underline;
  text-underline-offset: 3px;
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
  color: #547aa3;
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
  color: #3f86f0;
}
.farm-rank-bar {
  height: 8px;
  margin-top: 5px;
  border-radius: 5px;
  background: #d6eafb;
  overflow: hidden;
}
.farm-rank-bar i {
  display: block;
  height: 100%;
  border-radius: 5px;
  background: linear-gradient(90deg, #3b91f5, #2371f7);
}
body.dark .farm-rank {
  background: #0d3a6bba;
  border-color: #1b5a93;
  box-shadow: none;
}
body.dark .farm-rank-name {
  color: #d8ecff;
}
body.dark .farm-rank-value small { color: #8fbee4; }
body.dark .farm-rank-bar { background: #174b7d; }
</style>
