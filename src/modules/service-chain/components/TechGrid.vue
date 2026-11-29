<template>
  <div class="cp-tech">
    <div v-for="item in items" :key="item.name" class="cp-tech-item">
      <span class="cp-tech-name">{{ item.name }}</span>
      <div class="cp-tech-vals">
        <b class="cp-tech-sess">{{ item.sessionValue }}<small>{{ item.sessionUnit }}</small></b>
        <em class="cp-tech-part">{{ item.participantValue }}<small>{{ item.participantUnit }}</small></em>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { FigmaTechItem } from '../figmaData'

defineProps<{ items: FigmaTechItem[] }>()
</script>

<style scoped>
.cp-tech {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
  flex: 1 1 0;
}
.cp-tech-item {
  position: relative;
  display: flex;
  flex-direction: column;
  justify-content: center;
  min-width: 0;
  padding: 10px 12px 10px 14px;
  border: 1px solid rgba(255, 255, 255, 0.95);
  border-radius: 4px;
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.95) 0%, rgba(220, 238, 255, 0.85) 100%);
  box-shadow: 0 3px 8px rgba(22, 67, 135, 0.06);
  overflow: hidden;
}
.cp-tech-item::after {
  content: '';
  position: absolute;
  left: 8%;
  right: 8%;
  bottom: 0;
  height: 2px;
  background: linear-gradient(90deg, rgba(82, 186, 255, 0) 0%, rgba(82, 186, 255, 0.65) 28%, #c5fcff 50%, rgba(82, 186, 255, 0.65) 72%, rgba(82, 186, 255, 0) 100%);
  pointer-events: none;
}
.cp-tech-name {
  display: block;
  font-size: 18px;
  font-weight: 700;
  line-height: 24px;
  color: #164387;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.cp-tech-vals {
  display: grid;
  grid-template-columns: 60px minmax(0, 1fr);
  align-items: baseline;
  gap: 8px;
  margin-top: 8px;
  min-width: 0;
}
.cp-tech-sess,
.cp-tech-part {
  font-family: Bebas, "Microsoft YaHei", sans-serif;
  font-size: 26px;
  line-height: 28px;
  font-weight: 400;
  font-style: normal;
  white-space: nowrap;
}
.cp-tech-sess {
  color: #2371f7;
}
.cp-tech-part {
  color: #ff4f52;
  text-align: right;
}
.cp-tech-vals small {
  margin-left: 4px;
  font: 500 17px/22px "Microsoft YaHei", "PingFang SC", sans-serif;
  color: #164387;
}
body.dark .cp-tech-item {
  background: linear-gradient(180deg, #0e3562, #0a2a52);
  border-color: #1b5a93;
}
body.dark .cp-tech-name,
body.dark .cp-tech-vals small {
  color: #d8ecff;
}
</style>
