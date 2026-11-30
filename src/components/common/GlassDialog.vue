<template>
  <el-dialog
    v-model="visible"
    class="xt-glass-dialog"
    :class="dialogClass"
    :width="width"
    :style="{ height }"
    append-to="#stage"
    align-center
    :lock-scroll="false"
    :close-on-click-modal="closeOnClickModal"
    :show-close="false"
    :destroy-on-close="destroyOnClose"
    :z-index="zIndex"
    modal-class="xt-glass-mask"
    :aria-label="title"
  >
    <template #header>
      <header class="xgd-head">
        <span
          class="xgd-diamond"
          :style="{ backgroundImage: `url(${diamondIcon})` }"
          aria-hidden="true"
        ></span>
        <h2 class="xgd-title">{{ title }}</h2>
        <slot name="header-extra" />
        <button class="xgd-close" type="button" aria-label="关闭" @click="visible = false">×</button>
      </header>
    </template>

    <div class="xgd-body">
      <slot />
    </div>

    <template v-if="$slots.footer" #footer>
      <div class="xgd-foot">
        <slot name="footer" />
      </div>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useEscapeClose } from '@/composables/useEscapeClose';
import diamondIcon from '@/assets/image/farm/farmer-drawer-title.png';

/** 玻璃拟态弹框外壳：统一标题、菱形标记、关闭按钮、浅色遮罩与 Esc 关闭。 */
defineOptions({ name: 'GlassDialog' });

const props = withDefaults(
  defineProps<{
    open: boolean;
    title: string;
    width?: string;
    height?: string;
    dialogClass?: string;
    closeOnClickModal?: boolean;
    destroyOnClose?: boolean;
    zIndex?: number;
    /** 上层还有弹框时暂停 Esc，避免一次按键连关两层 */
    escSuspended?: boolean;
  }>(),
  {
    width: '800px',
    height: '598px',
    dialogClass: '',
    closeOnClickModal: true,
    destroyOnClose: false,
    zIndex: 90,
    escSuspended: false,
  },
);

const emit = defineEmits<{ close: [] }>();

const visible = computed({
  get: () => props.open,
  set: value => {
    if (!value) emit('close');
  },
});

useEscapeClose(
  computed(() => props.open && !props.escSuspended),
  () => emit('close'),
);
</script>

<style>
/* overlay 挂到 #stage：不用项目原有的 xt-mask 深色遮罩，保持地图底图可见 */
#stage .el-overlay.xt-glass-mask {
  background: rgba(7, 25, 44, 0.06);
  backdrop-filter: none;
}

#stage .el-overlay.xt-glass-mask .el-overlay-dialog {
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
}

.el-dialog.xt-glass-dialog {
  margin: 0;
  padding: 0;
  max-width: calc(100% - 40px);
  max-height: calc(100% - 32px);
  display: flex;
  flex-direction: column;
  border: 1px solid #e2f2ffb2;
  border-radius: 4px;
  background: #e2f2ffb2;
  box-shadow: 0 4px 20px 0 #8dceff80 inset;
  backdrop-filter: none;
  color: #164387;
  font-size: 16px;
  overflow: hidden;
}

.el-dialog.xt-glass-dialog .el-dialog__header {
  position: static;
  inset: auto;
  z-index: auto;
  height: 52px;
  margin: 0;
  padding: 0;
  border-bottom: 1px solid rgba(255, 255, 255, 0.68);
  background: rgba(255, 255, 255, 0.12);
}

.el-dialog.xt-glass-dialog .el-dialog__body {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  padding: 0;
  color: inherit;
  font-size: inherit;
  overflow: hidden;
}

.el-dialog.xt-glass-dialog .el-dialog__footer {
  padding: 0;
}

/* 原型样式里的全局 header 规则会把任意 <header> 绝对定位，这里显式还原常规流 */
.xgd-head {
  position: static;
  inset: auto;
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 0 15px;
}

.xgd-diamond {
  flex: none;
  width: 20px;
  height: 20px;
  background-repeat: no-repeat;
  background-position: center;
  background-size: contain;
}

.xgd-title {
  margin: 0;
  font-size: 16px;
  line-height: 22px;
  font-weight: 700;
  letter-spacing: 0;
  color: #164387;
}

.xgd-close {
  flex: none;
  width: 28px;
  height: 28px;
  margin-left: auto;
  padding: 0;
  border: 0;
  background: transparent;
  font-family: inherit;
  font-size: 16px;
  font-weight: 300;
  line-height: 1;
  color: #8ca7b9;
  cursor: pointer;
}

.xgd-close:hover,
.xgd-close:focus-visible {
  color: #164387;
}

.xgd-close:focus-visible {
  outline: 2px solid #2371f7;
  outline-offset: -2px;
}

.xgd-body {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  padding: 0 20px 10px;
  overflow: hidden;
}

.xgd-foot {
  padding: 0 20px 10px;
}

body.dark .el-dialog.xt-glass-dialog {
  border-color: rgba(49, 173, 225, 0.6);
  background: rgba(10, 42, 82, 0.9);
}

body.dark .el-dialog.xt-glass-dialog .el-dialog__header {
  background: rgba(14, 62, 108, 0.5);
  border-bottom-color: rgba(72, 163, 214, 0.35);
}

body.dark .xgd-title,
body.dark .xgd-close:hover,
body.dark .xgd-close:focus-visible {
  color: #c8edff;
}
</style>
