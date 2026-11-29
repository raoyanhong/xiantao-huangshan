<template>
  <div class="cp-warn">
    <a
      v-for="item in items"
      :key="item.id"
      class="cp-warn-row"
      :href="item.detailUrl"
      target="_blank"
      rel="noopener"
      :title="`${item.company ?? ''}｜${item.title}｜${item.summary}（${item.date}）`"
    >
      <img class="cp-warn-ico" :src="WARNING_ICONS[item.level]" alt="" />
      <b class="cp-warn-title">{{ item.title }}</b>
      <span class="cp-warn-sum">{{ item.summary }}</span>
      <time class="cp-warn-date">{{ item.date }}</time>
    </a>
  </div>
</template>

<script setup lang="ts">
import { WARNING_ICONS, type AdminWarning } from '../warning'

defineProps<{
  items: AdminWarning[]
}>()
</script>

<style scoped>
.cp-warn {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  gap: 5px;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-width: thin;
  scrollbar-color: #8FC7E855 transparent;
}
.cp-warn::-webkit-scrollbar {
  width: 4px;
}
.cp-warn::-webkit-scrollbar-thumb {
  background: #8FC7E855;
  border-radius: 2px;
}

/* 设计稿 524px 宽卡片 80px / 图标 53px / 标题 22px，按面板 400px 等比换算 */
.cp-warn-row {
  display: grid;
  flex: none;
  grid-template-columns: 40px minmax(0, 1fr) auto;
  grid-template-rows: 22px 20px;
  align-content: center;
  column-gap: 12px;
  min-width: 0;
  height: 61px;
  padding: 8px 12px;
  border: 1px solid #C8DEEE;
  border-radius: 7px;
  background: linear-gradient(90deg, #F4F9FE 0%, #E9F4FC 48%, #D2E4F2 100%);
  text-decoration: none;
}
.cp-warn-row:hover,
.cp-warn-row:focus-visible {
  outline: 2px solid #4D99DF;
  outline-offset: -2px;
}
.cp-warn-ico {
  grid-row: 1 / 3;
  align-self: center;
  width: 40px;
  height: 40px;
  object-fit: contain;
}
/* 标题独占第一行整宽；副标题与日期同处第二行，与设计稿一致 */
.cp-warn-title {
  grid-column: 2 / 4;
  grid-row: 1;
  overflow: hidden;
  font-size: 16px;
  font-weight: 700;
  line-height: 22px;
  color: #174387;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.cp-warn-sum {
  grid-column: 2;
  grid-row: 2;
  overflow: hidden;
  font-size: 15px;
  line-height: 20px;
  color: #41669E;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.cp-warn-date {
  grid-column: 3;
  grid-row: 2;
  align-self: end;
  font-size: 15px;
  line-height: 20px;
  color: #3D649D;
  white-space: nowrap;
}
</style>

<style>
body.dark .cp-warn-row {
  background: linear-gradient(90deg, #0B2E57dd, #082646cc);
  border-color: #1B5A93;
}
body.dark .cp-warn-title {
  color: #D8ECFF;
}
body.dark .cp-warn-sum {
  color: #9CC8E8;
}
body.dark .cp-warn-date {
  color: #7FA8CC;
}
body.dark .cp-warn::-webkit-scrollbar-thumb {
  background: #3E6F9F88;
}
</style>
