<template>
  <div class="farm-header-actions">
    <span v-if="count" class="farm-header-count">{{ count }}</span>
    <button
      v-if="more"
      class="farm-header-more"
      type="button"
      :aria-label="`查看${title}更多数据`"
      @click="emit('more')"
    >更多&gt;</button>
  </div>
</template>

<script setup lang="ts">
withDefaults(
  defineProps<{
    /** 落在标题右侧浅蓝斜切带内的站数文案 */
    count?: string
    /** 面板名，用于「更多」按钮的 aria-label */
    title: string
    /** 是否渲染「更多>」按钮 */
    more?: boolean
  }>(),
  { count: '', more: false },
)

const emit = defineEmits<{ more: [] }>()
</script>

<style scoped>
.farm-header-actions {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  width: 100%;
}
.farm-header-count {
  margin-left: 28px;
  font-size: 16px;
  color: #164387;
  white-space: nowrap;
}
.farm-header-more {
  flex: none;
  border: 1px solid #8fc7e8;
  border-radius: 3px;
  background: #ffffffcc;
  padding: 1px 10px;
  font-family: inherit;
  font-size: 16px;
  line-height: 24px;
  color: #164387;
  cursor: pointer;
}
.farm-header-more:hover {
  background: #d8eeff;
}
body.dark .farm-header-count {
  color: #d8ecff;
}
body.dark .farm-header-more {
  background: #0a2a52cc;
  border-color: #1b5a93;
  color: #bfe7ff;
}
</style>
