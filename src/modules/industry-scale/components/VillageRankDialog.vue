<template>
  <el-dialog
    v-model="visible"
    class="xt-dialog vd-dialog"
    width="1040px"
    append-to="#stage"
    align-center
    :lock-scroll="false"
    :z-index="80"
    :show-close="false"
    modal-class="xt-mask"
    :aria-label="`${dimension}养殖户数明细`"
  >
    <template #header>
      <div class="vd-head">
        <span class="vd-dia" />
        <div class="vd-txt">
          <h2 id="vd-title">{{ dimension }}养殖户数明细<em>产业规模 · 申请登记表汇总</em></h2>
        </div>
        <button class="vd-close" type="button" aria-label="关闭" @click="visible = false">✕</button>
      </div>
    </template>

    <div class="vd-top">
      <div class="vd-kpi">
        <div><span>会员总数</span><b>{{ fmt(meta.memberTotal) }}<small>户</small></b></div>
        <div><span>养殖面积</span><b>{{ (meta.areaMu / 10000).toFixed(2) }}<small>万亩</small></b></div>
        <div><span>网箱</span><b>{{ (meta.cages / 10000).toFixed(1) }}<small>万口</small></b></div>
        <div><span>列出{{ dimension }}</span><b>{{ meta.villageListed }}<small>个</small></b></div>
      </div>
      <p class="vd-scope">
        统计口径：申请登记表 {{ fmt(meta.memberTotal) }} 户；{{ meta.villageListed }} 个{{ dimension }}合计
        {{ fmt(meta.villageListedHouseholds) }} 户（含未归属 {{ fmt(meta.unassignedHouseholds) }} 户）
      </p>
    </div>

    <div class="vd-table">
      <div class="vd-tbody">
        <div class="vd-thead">
          <span class="c-no">排名</span>
          <span class="c-name">{{ dimension }}</span>
          <button
            v-for="col in columns"
            :key="col.key"
            class="c-num"
            :class="{ on: sortKey === col.key }"
            type="button"
            @click="toggleSort(col.key)"
          >
            {{ col.label }}
            <i>{{ sortKey === col.key ? (sortAsc ? '▲' : '▼') : '↕' }}</i>
          </button>
        </div>
        <div v-for="(row, index) in sorted" :key="row.village" class="vd-row" :class="{ un: row.unknown }">
          <span class="c-no">{{ row.unknown ? '—' : namedRank(index) }}</span>
          <span class="c-name" :title="row.village">
            {{ row.village }}<em v-if="row.unknown">未归属</em>
          </span>
          <span class="c-num">{{ fmt(row.households) }}</span>
          <span class="c-num">{{ row.areaMu.toFixed(1) }}</span>
          <span class="c-num">{{ fmt(row.cages) }}</span>
        </div>
      </div>
    </div>

    <p class="vd-note">{{ meta.note }}</p>
  </el-dialog>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useEscapeClose } from '@/composables/useEscapeClose'
import type { IndustryMeta, VillageRankItem } from '../types'

type SortKey = 'households' | 'areaMu' | 'cages'

const props = defineProps<{
  open: boolean
  items: VillageRankItem[]
  meta: IndustryMeta
  dimension?: string
}>()

const emit = defineEmits<{
  close: []
}>()

/** el-dialog 双向绑定：关闭时交给父级收口 */
const visible = computed({
  get: () => props.open,
  set: value => {
    if (!value) emit('close')
  },
})

useEscapeClose(visible, () => emit('close'))

const columns: { key: SortKey; label: string }[] = [
  { key: 'households', label: '户数' },
  { key: 'areaMu', label: '养殖面积（亩）' },
  { key: 'cages', label: '网箱（口）' },
]

const sortKey = ref<SortKey>('households')
const sortAsc = ref(false)

const sorted = computed(() => {
  const list = props.items
  const key = sortKey.value
  return [...list].sort((a, b) => {
    // 未归属是汇总兜底项，不参与村组名次，始终排在最后
    if (!!a.unknown !== !!b.unknown) return a.unknown ? 1 : -1
    return sortAsc.value ? a[key] - b[key] : b[key] - a[key]
  })
})

/** 名次只统计村组行，未归属不占名次 */
function namedRank(index: number) {
  return sorted.value.slice(0, index + 1).filter(row => !row.unknown).length
}

function toggleSort(key: SortKey) {
  if (sortKey.value === key) {
    sortAsc.value = !sortAsc.value
    return
  }
  sortKey.value = key
  sortAsc.value = false
}

function fmt(value: number) {
  return value.toLocaleString('en-US')
}
</script>

<style>
.vd-dialog {
  width: 1040px;
  max-height: 840px;
  display: flex;
  flex-direction: column;
  padding-bottom: 14px;
  border: 1px solid var(--line);
  border-radius: 18px;
  background: var(--panel);
  box-shadow: 0 24px 60px #041a3359;
  overflow: hidden;
}
.vd-head {
  flex: none;
  min-height: 60px;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 18px;
  background: var(--heading, linear-gradient(110deg, #ffffff, #e3f2fc));
  border-bottom: 1px solid var(--divider, #8fc7e866);
}
.vd-dia {
  width: 15px;
  height: 15px;
  flex: none;
  transform: rotate(45deg);
  border: 2px solid #fff;
  background: linear-gradient(135deg, #1685cf, #44b3ef);
  box-shadow: 0 0 0 1px var(--line);
}
.vd-txt {
  flex: 1;
  min-width: 0;
}
.vd-txt h2 {
  margin: 0;
  font-size: 24px;
  line-height: 32px;
  font-weight: 700;
  color: var(--brand);
  white-space: nowrap;
}
.vd-txt h2 em {
  margin-left: 8px;
  font-style: normal;
  font-size: 15px;
  font-weight: 400;
  color: var(--sub);
}
.vd-close {
  flex: none;
  width: 34px;
  height: 34px;
  border: 1px solid var(--line);
  border-radius: 8px;
  background: linear-gradient(#eaf6fff2, #c7e3f7e8);
  color: var(--brand);
  font-size: 17px;
  line-height: 1;
  cursor: pointer;
}
.vd-close:hover {
  background: linear-gradient(#2e86d8, #0a4f8a);
  border-color: var(--brand);
  color: #fff;
}
.vd-top {
  flex: none;
  padding: 14px 18px 0;
}
.vd-kpi {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
}
.vd-kpi > div {
  padding: 8px 14px;
  border: 1px solid #ffffff;
  border-radius: 8px;
  background: linear-gradient(#ffffffeb, #e1f0fcd9);
  box-shadow: inset 0 0 0 1px #8fc7e899, 0 3px 10px #0a4f8a14;
}
.vd-kpi span {
  display: block;
  font-size: 13px;
  line-height: 19px;
  color: var(--sub);
}
.vd-kpi b {
  font-family: Bebas, "Microsoft YaHei", sans-serif;
  font-size: 30px;
  line-height: 34px;
  font-weight: 400;
  color: var(--brand);
}
.vd-kpi b small {
  margin-left: 4px;
  font: 400 13px/20px "Microsoft YaHei", sans-serif;
  color: var(--sub);
}
.vd-scope {
  margin: 10px 0 12px;
  font-size: 13px;
  line-height: 19px;
  color: var(--sub);
}
.vd-table {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  margin: 0 18px;
  border: 1px solid #8fc7e866;
  background: #ffffffb8;
}
.vd-thead,
.vd-row {
  display: grid;
  grid-template-columns: 64px minmax(0, 1.5fr) minmax(0, 1fr) minmax(0, 1fr) minmax(0, 1fr);
  align-items: center;
  gap: 8px;
  padding: 0 12px;
}
.vd-thead {
  position: sticky;
  top: 0;
  z-index: 2;
  height: 38px;
  font-size: 13px;
  color: var(--sub);
  background: #eaf6ff;
  border-bottom: 1px solid #8fc7e866;
}
.vd-thead .c-num {
  display: inline-flex;
  align-items: center;
  justify-content: flex-end;
  gap: 4px;
  padding: 0;
  border: 0;
  background: none;
  color: inherit;
  font: inherit;
  cursor: pointer;
}
.vd-thead .c-num i {
  font-style: normal;
  font-size: 11px;
  color: #8fb7d4;
}
.vd-thead .c-num.on {
  color: var(--brand);
  font-weight: 700;
}
.vd-thead .c-num.on i {
  color: var(--teal);
}
.vd-tbody {
  flex: 1;
  min-height: 0;
  overflow: auto;
}
.vd-tbody::-webkit-scrollbar {
  width: 6px;
}
.vd-tbody::-webkit-scrollbar-track {
  background: #0a4f8a0f;
  border-radius: 3px;
}
.vd-tbody::-webkit-scrollbar-thumb {
  background: #0a4f8a66;
  border-radius: 3px;
}
.vd-row {
  min-height: 40px;
  font-size: 15px;
  border-bottom: 1px dashed #8fc7e855;
}
.vd-row:nth-child(even) {
  background: #f7fbff99;
}
.vd-row:hover {
  background: #eaf6ff;
}
.vd-row .c-no {
  font-family: Bebas, "Microsoft YaHei", sans-serif;
  font-size: 18px;
  color: var(--sub);
  text-align: center;
}
.vd-row .c-name {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  color: var(--ink);
}
.vd-row .c-name em {
  flex: none;
  padding: 0 6px;
  border: 1px solid #f5dcae;
  border-radius: 3px;
  background: #fff4e2;
  color: var(--orange);
  font-style: normal;
  font-size: 11px;
  line-height: 18px;
}
.vd-row .c-num {
  font-family: Bebas, "Microsoft YaHei", sans-serif;
  font-size: 19px;
  color: var(--brand);
  text-align: right;
}
.vd-row.un .c-num,
.vd-row.un .c-name {
  color: var(--gray);
}
.vd-note {
  flex: none;
  margin: 10px 18px 0;
  font-size: 12.5px;
  line-height: 18px;
  color: var(--sub);
}
</style>

<!-- 深色主题覆盖：非 scoped，确保 body.dark 祖先选择器生效 -->
<style>
body.dark body.dark .vd-dialog {
  border-color: #1b5a93;
  background: linear-gradient(160deg, #0c3153f7, #061c3bf5 60%, #0a2a4bf5);
  box-shadow: 0 30px 80px #000b, inset 0 0 0 1px #6bd1ff29;
}
body.dark .vd-dialog .vd-head {
  background: var(--heading, linear-gradient(110deg, #0e4d80, #12335b));
  border-bottom-color: var(--divider, #1b5a93);
}
body.dark .vd-dialog .vd-dia {
  border-color: #d8f4ff;
  background: linear-gradient(135deg, #26d6c6, #44b3ef);
  box-shadow: 0 0 0 1px #1b5a93, 0 0 10px #44b3ef66;
}
body.dark .vd-dialog .vd-txt h2 {
  color: #eaf7ff;
}
body.dark .vd-dialog .vd-txt h2 em {
  color: #8fbee4;
}
body.dark .vd-dialog .vd-close {
  border-color: #1b5a93;
  background: #0d3a6b;
  color: #bddcf7;
}
body.dark .vd-dialog .vd-close:hover {
  background: var(--selected, linear-gradient(135deg, #1685cf, #44b3ef));
  border-color: #6deeff;
  color: #fff;
}
body.dark .vd-dialog .vd-kpi > div {
  border-color: #1b5a93;
  background: linear-gradient(#0b2e57, #082646);
  box-shadow: inset 0 0 0 1px #1b5a9388, 0 3px 10px #0006;
}
body.dark .vd-dialog .vd-kpi span {
  color: #8fbee4;
}
body.dark .vd-dialog .vd-kpi b {
  color: #6deeff;
}
body.dark .vd-dialog .vd-kpi b small {
  color: #8fbee4;
}
body.dark .vd-dialog .vd-scope {
  color: #abc6e6;
}
body.dark .vd-dialog .vd-table {
  border-color: #1b5a93;
  background: #08213fb3;
}
body.dark .vd-dialog .vd-thead {
  background: #0d3a6b;
  border-bottom-color: #1b5a93;
  color: #9cc4e4;
}
body.dark .vd-dialog .vd-thead .c-num i {
  color: #5f8fb5;
}
body.dark .vd-dialog .vd-thead .c-num.on {
  color: #6deeff;
}
body.dark .vd-dialog .vd-thead .c-num.on i {
  color: #26d6c6;
}
body.dark .vd-dialog .vd-tbody::-webkit-scrollbar-track {
  background: #0a2a52;
}
body.dark .vd-dialog .vd-tbody::-webkit-scrollbar-thumb {
  background: #1b5a93;
}
body.dark .vd-dialog .vd-row {
  border-bottom-color: #1b5a9366;
}
body.dark .vd-dialog .vd-row:nth-child(even) {
  background: #0b2e5766;
}
body.dark .vd-dialog .vd-row:hover {
  background: #123c68;
}
body.dark .vd-dialog .vd-row .c-no {
  color: #7fb0dc;
}
body.dark .vd-dialog .vd-row .c-name {
  color: #d8ecff;
}
body.dark .vd-dialog .vd-row .c-num {
  color: #4fc3f7;
}
body.dark .vd-dialog .vd-row .c-name em {
  border-color: #6b5430;
  background: #3a2a12;
  color: #ffb84d;
}
body.dark .vd-dialog .vd-row.un .c-num,
body.dark .vd-dialog .vd-row.un .c-name {
  color: #8ba8c4;
}
body.dark .vd-dialog .vd-note {
  color: #8fbee4;
}
</style>
