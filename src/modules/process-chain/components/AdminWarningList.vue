<template>
  <div class="cp-warn">
    <div v-for="item in items" :key="item.id" class="cp-warn-row" :title="item.title">
      <img class="cp-warn-ico" :src="WARNING_ICONS[item.level]" alt="" />
      <div class="cp-warn-main">
        <b class="cp-warn-title">{{ item.title }}</b>
        <span class="cp-warn-sum">{{ item.summary }}</span>
      </div>
      <time class="cp-warn-date">{{ item.date }}</time>
    </div>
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
  gap: 6px;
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

.cp-warn-row {
  display: flex;
  flex: none;
  align-items: flex-start;
  gap: 7px;
  min-width: 0;
  padding: 6px 7px;
  border: 1px solid #8FC7E866;
  border-radius: 6px;
  background: #FFFFFFcc;
}
.cp-warn-ico {
  width: 22px;
  height: 22px;
  flex: none;
  object-fit: contain;
}
.cp-warn-main {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}
.cp-warn-title {
  overflow: hidden;
  font-size: 13px;
  font-weight: 700;
  line-height: 18px;
  color: var(--brand);
  white-space: nowrap;
  text-overflow: ellipsis;
}
.cp-warn-sum {
  overflow: hidden;
  font-size: 12px;
  line-height: 16px;
  color: var(--sub);
  white-space: nowrap;
  text-overflow: ellipsis;
}
.cp-warn-date {
  flex: none;
  margin-top: 1px;
  font-size: 11px;
  line-height: 16px;
  color: var(--gray);
  white-space: nowrap;
}
</style>

<style>
body.dark .cp-warn-row {
  background: linear-gradient(#0B2E57dd, #082646cc);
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
