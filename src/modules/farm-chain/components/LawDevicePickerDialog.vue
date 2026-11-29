<template>
  <el-dialog
    v-model="visible"
    class="xt-dialog xt-detail-dialog"
    width="640px"
    :append-to="appendTo"
    align-center
    :lock-scroll="false"
    :z-index="zIndex"
    :show-close="false"
    modal-class="xt-mask"
    aria-label="选择执法仪"
  >
    <template #header>
      <div class="dt-head">
        <span class="dt-dia" />
        <div class="dt-txt">
          <h2>
            选择执法仪
            <em>共 {{ devices.length }} 台 · 在线 {{ onlineCount }} · 离线 {{ devices.length - onlineCount }}</em>
          </h2>
        </div>
        <button class="dt-close" type="button" aria-label="关闭" @click="visible = false">✕</button>
      </div>
    </template>

    <div class="dt-bar">
      <span class="dt-hint">点击设备填入当前画面格，离线设备也可选中</span>
    </div>

    <div class="dt-table">
      <div class="dt-scroll">
        <div class="dt-thead law-cols">
          <span>设备名称</span>
          <span>设备编号</span>
          <span>所属单位</span>
          <span class="r">状态</span>
        </div>

        <button
          v-for="device in devices"
          :key="device.id"
          type="button"
          class="dt-row law-cols"
          :class="{ off: !device.online, cur: device.id === currentId }"
          @click="pick(device)"
        >
          <span class="nm">
            {{ device.name }}
            <i v-if="device.id === currentId" class="cur-tag">当前</i>
          </span>
          <span class="no">{{ device.code }}</span>
          <span class="unit" :title="device.unit">{{ device.unit }}</span>
          <span class="r">
            <i class="st" :class="device.online ? 'on' : 'off'">{{ device.online ? '在线' : '离线' }}</i>
          </span>
        </button>
      </div>
    </div>

    <div class="dt-foot">
      <span class="dt-count">离线设备置灰但可选中，选中后该格显示离线标识</span>
    </div>
  </el-dialog>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useEscapeClose } from '@/composables/useEscapeClose';
import type { LawEnforcementDevice } from '../mock/lawEnforcement';

const props = withDefaults(
  defineProps<{
    open: boolean;
    devices: LawEnforcementDevice[];
    /** 当前画面格已分配的设备 id */
    currentId?: string | null;
    /** 弹框挂载位置：普通状态挂到 #stage，全屏时挂到视频卡片内 */
    appendTo?: string;
    zIndex?: number;
  }>(),
  { currentId: null, appendTo: '#stage', zIndex: 90 },
);

const emit = defineEmits<{ close: []; pick: [device: LawEnforcementDevice] }>();

const visible = computed({
  get: () => props.open,
  set: value => {
    if (!value) emit('close');
  },
});

useEscapeClose(visible, () => emit('close'));

const onlineCount = computed(() => props.devices.filter(device => device.online).length);

function pick(device: LawEnforcementDevice) {
  emit('pick', device);
  emit('close');
}
</script>

<style scoped>
.law-cols {
  grid-template-columns: 110px 122px minmax(0, 1fr) 52px;
}
.nm {
  display: flex;
  align-items: center;
  gap: 5px;
  min-width: 0;
  overflow: hidden;
  font-size: 13.5px;
  color: var(--ink);
  text-overflow: ellipsis;
  white-space: nowrap;
}
.cur-tag {
  flex: none;
  padding: 0 4px;
  border-radius: 3px;
  background: color-mix(in srgb, var(--teal) 16%, transparent);
  color: var(--teal);
  font-size: 11px;
  line-height: 15px;
  font-style: normal;
}
.no {
  overflow: hidden;
  font-family: Bebas, 'Microsoft YaHei', sans-serif;
  font-size: 14px;
  letter-spacing: 0.3px;
  color: var(--brand);
  text-overflow: ellipsis;
  white-space: nowrap;
}
.unit {
  overflow: hidden;
  font-size: 13px;
  color: var(--sub);
  text-overflow: ellipsis;
  white-space: nowrap;
}
.st {
  display: inline-block;
  padding: 0 6px;
  border-radius: 8px;
  font-size: 12px;
  line-height: 17px;
  font-style: normal;
  white-space: nowrap;
}
.st.on {
  background: color-mix(in srgb, var(--green) 14%, transparent);
  color: var(--green);
}
.st.off {
  background: color-mix(in srgb, var(--gray) 16%, transparent);
  color: var(--gray);
}
/* 离线设备置灰，但仍保持可选中 */
.dt-row.off {
  opacity: 0.6;
}
.dt-row.off:hover {
  opacity: 0.9;
}
.dt-row.cur {
  background: color-mix(in srgb, var(--accent) 14%, transparent);
}
</style>
