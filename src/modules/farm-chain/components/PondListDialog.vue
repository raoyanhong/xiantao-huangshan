<template>
  <el-dialog
    v-model="visible"
    class="xt-dialog xt-detail-dialog"
    width="780px"
    append-to="#stage"
    align-center
    :lock-scroll="false"
    :z-index="90"
    :show-close="false"
    modal-class="xt-mask"
    aria-label="塘口清单"
  >
    <template #header>
      <div class="dt-head">
        <span class="dt-dia" />
        <div class="dt-txt">
          <h2>塘口清单<em>{{ farmerName ? `${farmerName} · 塘口台账` : '塘口台账' }}</em></h2>
        </div>
        <button class="dt-close" type="button" aria-label="关闭" @click="visible = false">✕</button>
      </div>
    </template>

    <div v-if="tip" class="dt-bar">
      <span class="dt-tip" role="status">{{ tip }}</span>
    </div>

    <div class="dt-table">
      <div class="dt-scroll">
        <div class="dt-thead pond-cols">
          <span>编号 / 序号</span>
          <span>位置名称</span>
          <span>所属乡镇</span>
          <span>更新时间</span>
        </div>

        <div v-if="state === 'loading'" class="dt-empty">正在加载塘口清单…</div>
        <div v-else-if="state === 'error'" class="dt-empty is-error">
          塘口清单加载失败{{ error ? `：${error}` : '' }}，请稍后重试
        </div>
        <div v-else-if="!ponds.length" class="dt-empty">该养殖户名下暂无塘口</div>
        <template v-else>
          <button
            v-for="(pond, i) in ponds"
            :key="pond.id"
            class="dt-row pond-cols"
            type="button"
            :title="hasCoord(pond) ? '在地图定位该塘口' : '该塘口暂无坐标，无法定位'"
            @click="pick(pond)"
          >
            <span class="no">{{ pond.no || String(i + 1).padStart(2, '0') }}</span>
            <span class="place" :title="pond.location">{{ pond.location || '—' }}</span>
            <span class="place" :title="pond.district">{{ pond.district || '—' }}</span>
            <span class="time">{{ timeLabel(pond.updatedAt) }}</span>
          </button>
        </template>
      </div>
    </div>

    <div class="dt-foot">
      <span class="dt-count">
        已上图 {{ locatedCount }} 个 · 仅档案 {{ ponds.length - locatedCount }} 个
      </span>
    </div>
  </el-dialog>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import { useEscapeClose } from '@/composables/useEscapeClose';
import type { FarmerPondRef } from '../types';

const props = defineProps<{
  open: boolean;
  ponds: FarmerPondRef[];
  state?: 'loading' | 'ready' | 'error';
  error?: string;
  farmerName?: string;
}>();

const emit = defineEmits<{ close: []; locate: [pond: FarmerPondRef] }>();

const visible = computed({
  get: () => props.open,
  set: value => {
    if (!value) emit('close');
  },
});

useEscapeClose(visible, () => emit('close'));

const tip = ref('');
let tipTimer: ReturnType<typeof setTimeout> | undefined;

function showTip(text: string) {
  tip.value = text;
  if (tipTimer) clearTimeout(tipTimer);
  tipTimer = setTimeout(() => {
    tip.value = '';
  }, 3000);
}

watch(
  () => [props.open, props.ponds],
  () => {
    tip.value = '';
    if (tipTimer) clearTimeout(tipTimer);
  },
);

onBeforeUnmount(() => {
  if (tipTimer) clearTimeout(tipTimer);
});

const locatedCount = computed(() => props.ponds.filter(hasCoord).length);

function hasCoord(pond: FarmerPondRef): boolean {
  return (
    typeof pond.lon === 'number' &&
    typeof pond.lat === 'number' &&
    Number.isFinite(pond.lon) &&
    Number.isFinite(pond.lat)
  );
}

function timeLabel(value?: string): string {
  if (!value) return '—';
  return value.replace('T', ' ').slice(0, 16);
}

function pick(pond: FarmerPondRef) {
  if (!hasCoord(pond)) {
    showTip('该塘口暂无坐标，无法定位');
    return;
  }
  emit('locate', pond);
  emit('close');
}
</script>

<style scoped>
.pond-cols {
  grid-template-columns: 76px minmax(0, 1fr) 96px 128px;
}
.no {
  overflow: hidden;
  font-family: Bebas, 'Microsoft YaHei', sans-serif;
  font-size: 15.5px;
  letter-spacing: 0.4px;
  color: var(--brand);
  text-overflow: ellipsis;
  white-space: nowrap;
}
.time {
  overflow: hidden;
  font-size: 12.5px;
  color: var(--sub);
  text-overflow: ellipsis;
  white-space: nowrap;
}
.place {
  overflow: hidden;
  font-size: 13px;
  color: var(--sub);
  text-overflow: ellipsis;
  white-space: nowrap;
}
.dt-tip {
  font-size: 12.5px;
  color: #b8503a;
}
:global(body.dark) .dt-tip {
  color: #ffb4a2;
}
.dt-empty.is-error {
  color: #b8503a;
}
:global(body.dark) .dt-empty.is-error {
  color: #ffb4a2;
}
</style>
