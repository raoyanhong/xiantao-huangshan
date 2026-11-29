<template>
  <component :is="as" class="panel-block-title">
    <span class="panel-block-title__text"><slot>{{ title }}</slot></span>
    <span v-if="$slots.action" class="panel-block-title__action">
      <slot name="action" />
    </span>
  </component>
</template>

<script setup lang="ts">
withDefaults(
  defineProps<{
    /** 纯文本标题；需要行内富文本时改用默认插槽 */
    title?: string
    /** 语义标签：面板内默认 h3 */
    as?: 'h2' | 'h3' | 'h4' | 'div'
  }>(),
  { title: '', as: 'h3' },
)
</script>

<style scoped>
/* 二级标题：以首页「价格指数」为基准，竖条 + 深蓝 900 字重 */
.panel-block-title {
  position: relative;
  display: flex;
  align-items: center;
  gap: 8px;
  margin: var(--panel-block-title-margin, 0 0 8px);
  padding-left: 12px;
  font-size: 18px;
  line-height: 24px;
  font-weight: 900;
  letter-spacing: 1px;
  color: #164387;
}
.panel-block-title::before {
  content: '';
  position: absolute;
  top: 3px;
  left: 0;
  width: 4px;
  height: 16px;
  border-radius: 2px;
  background: #2371f7;
}
.panel-block-title__text {
  flex: none;
}
.panel-block-title__action {
  display: inline-flex;
  flex: none;
  align-items: center;
  gap: 6px;
  margin-left: auto;
}
</style>

<style>
body.dark .panel-block-title {
  color: #c8edff;
}
</style>
