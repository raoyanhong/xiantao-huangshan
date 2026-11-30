<template>
  <SidePanel
    title="养殖会员列表"
    overlay
    body-class="ml-body"
    :body-style="{ '--sp-body-padding': '12px 16px 0' }"
    @close="emit('close')"
  >
    <div class="ml-search">
      <input
        v-model="keywordInput"
        type="text"
        aria-label="搜索养殖会员"
        @keyup.enter="applySearch"
      />
      <button type="button" aria-label="搜索" title="搜索" @click="applySearch">
        <svg viewBox="0 0 20 20" aria-hidden="true">
          <circle cx="8.6" cy="8.6" r="5.6" />
          <path d="M12.8 12.8 17.4 17.4" />
        </svg>
      </button>
    </div>

    <div class="ml-list">
      <button
        v-for="item in rows"
        :key="item.id"
        class="ml-card"
        :class="{ on: item.id === selectedId }"
        type="button"
        :aria-pressed="item.id === selectedId"
        :title="`查看 ${item.name} 的会员详情`"
        @click="onSelect(item)"
      >
        <img
          class="ml-mark"
          :src="item.id === selectedId ? markSelected : markNormal"
          alt=""
          aria-hidden="true"
        />
        <div class="ml-main">
          <div class="ml-row">
            <b>{{ item.name }}</b>
            <span v-if="item.tel" class="ml-tel">
              <img :src="phoneIcon" alt="" aria-hidden="true" />
              {{ item.tel }}
            </span>
          </div>
          <p class="ml-addr">{{ item.addr }}</p>
        </div>
      </button>
      <p v-if="loading" class="ml-note">正在加载养殖会员…</p>
      <p v-else-if="error" class="ml-note">{{ error }}</p>
      <p v-else-if="!rows.length" class="ml-note">未找到匹配的养殖会员</p>
    </div>

    <template #footer>
      <Pager
        class="ml-foot"
        :page="page"
        :total="total"
        :page-size="MEMBER_PAGE_SIZE"
        label="会员列表分页"
        @change="go"
      >
        <template #prefix>
          <span class="ml-total">共 <b>{{ total }}</b> 户</span>
        </template>
      </Pager>
    </template>
  </SidePanel>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import SidePanel from '@/components/panel/SidePanel.vue';
import Pager from '@/components/data-widgets/Pager.vue';
import { useRegionStore } from '@/stores/region';
import markNormal from '@/assets/image/farm/member-mark.png';
import markSelected from '@/assets/image/farm/member-mark-sel.png';
import phoneIcon from '@/assets/image/farm/icon-phone.png';
import { MEMBER_PAGE_SIZE, fetchMemberPage } from '../memberList';
import type { FarmerRecord } from '../types';

const props = defineProps<{
  /** 从详情返回列表时，恢复上一次选中的会员 */
  activeId?: string;
}>();

const emit = defineEmits<{
  close: [];
  select: [farmer: FarmerRecord];
}>();

const rows = ref<FarmerRecord[]>([]);
const total = ref(0);
const page = ref(1);
const keyword = ref('');
const keywordInput = ref('');
const loading = ref(false);
const error = ref('');
const selectedId = ref(props.activeId || '');
const region = useRegionStore();
/** 列表跟随地图区划筛选：选中乡镇时只查该镇养殖户 */
const district = computed(() => region.selected?.name || '全市');

watch(
  () => props.activeId,
  value => {
    if (value) selectedId.value = value;
  },
);

/* 页码窗口 / 边界裁剪 / 禁用态统一由公共 Pager 组件处理，
   这里只维护 page 与数据加载。 */
let loadSeq = 0;
async function load() {
  const seq = ++loadSeq;
  loading.value = true;
  error.value = '';
  try {
    const result = await fetchMemberPage(page.value, keyword.value, district.value);
    if (seq !== loadSeq) return;
    rows.value = result.rows;
    total.value = result.total;
    if (page.value > Math.max(1, Math.ceil(total.value / MEMBER_PAGE_SIZE))) {
      page.value = Math.max(1, Math.ceil(total.value / MEMBER_PAGE_SIZE));
    }
  } catch (e) {
    if (seq !== loadSeq) return;
    rows.value = [];
    total.value = 0;
    error.value = e instanceof Error ? `养殖会员加载失败：${e.message}` : '养殖会员加载失败';
  } finally {
    if (seq === loadSeq) loading.value = false;
  }
}

/** 区划切换后回到第一页并重新查询 */
watch(district, () => {
  page.value = 1;
  void load();
});

function go(next: number) {
  if (next === page.value) return;
  page.value = next;
  void load();
}

function applySearch() {
  const value = keywordInput.value.trim();
  if (value === keyword.value) return;
  keyword.value = value;
  page.value = 1;
  void load();
}

/** 输入停顿 300ms 自动搜索，回车 / 放大镜按钮立即搜索 */
let searchTimer: number | undefined;
watch(keywordInput, () => {
  window.clearTimeout(searchTimer);
  searchTimer = window.setTimeout(applySearch, 300);
});

function onSelect(item: FarmerRecord) {
  selectedId.value = item.id;
  emit('select', item);
}

onMounted(() => void load());
onBeforeUnmount(() => window.clearTimeout(searchTimer));
</script>

<style scoped>
/* 搜索：白色输入框 + 独立搜索按钮 */
.ml-search {
  display: flex;
  flex: none;
  gap: 8px;
  margin-bottom: 12px;
}
.ml-search input {
  flex: 1 1 auto;
  min-width: 0;
  height: 40px;
  padding: 0 15px;
  border: 1px solid #EAF6FF;
  border-radius: 4px;
  background: linear-gradient(90.68deg, rgba(254, 254, 255, 0.88) -10.5%, rgba(220, 238, 255, 0.78) 107.48%);
  box-shadow: 0 2px 8px #2b7cc414;
  font: inherit;
  font-size: 16px;
  color: #164387;
  outline: none;
}

.ml-search button {
  display: grid;
  flex: none;
  place-items: center;
  width: 44px;
  height: 40px;
  padding: 0;
  border-radius: 4px;
  border: 1px solid #EAF6FF;
  background: linear-gradient(180deg, #FFFFFF 0%, #CBE5F8 100%);
  cursor: pointer;
}
.ml-search button:hover {
  background: #f0f8ff;
}
.ml-search button:focus-visible {
  outline: 2px solid #2471f7;
  outline-offset: 1px;
}
.ml-search svg {
  width: 20px;
  height: 20px;
  fill: none;
  stroke: #4B8FDA;
  stroke-width: 1.8;
  stroke-linecap: round;
}

/* 会员卡片 */
.ml-list {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  gap: 10px;
  min-height: 0;
  padding-right: 2px;
  overflow-y: auto;
  scrollbar-width: thin;
  scrollbar-color: #8fc7e899 transparent;
}
.ml-list::-webkit-scrollbar {
  width: 5px;
}
.ml-list::-webkit-scrollbar-thumb {
  border-radius: 3px;
  background: #8fc7e899;
}
.ml-card {
  display: flex;
  flex: none;
  align-items: center;
  gap: 10px;
  width: 100%;
  min-height: 64px;
  padding: 10px 15px;
  border: 0;
  border-radius: 4px;
  background: linear-gradient(91.86deg, rgba(254, 254, 255, 0.88) -10.11%, rgba(220, 238, 255, 0.78) 107.13%);
  box-shadow: 0 2px 8px rgba(220, 238, 255, 0.78);
  border: 1px solid #EAF6FF;
  font: inherit;
  text-align: left;
  cursor: pointer;
  transition: transform 0.15s, box-shadow 0.15s;
}
.ml-card:hover {
  transform: translateY(-1px);
  box-shadow: 0 6px 14px rgba(220, 238, 255, 0.78);

}
.ml-card:focus-visible {
  outline: 2px solid #2471f7;
  outline-offset: 1px;
}
.ml-mark {
  display: block;
  flex: none;
  width: 40px;
  height: 40px;
  object-fit: contain;
}
.ml-main {
  flex: 1 1 auto;
  min-width: 0;
}
.ml-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}
.ml-row b {
  overflow: hidden;
  font-size: 16px;
  font-weight: 700;
  line-height: 16px;
  color: #174387;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.ml-tel {
  display: inline-flex;
  flex: none;
  align-items: baseline;
  gap: 3px;
  font-size: 14px;
  letter-spacing: 0.2px;
  color: #2371F7;
}
.ml-tel img {
  display: block;
  width: 14px;
  height: 14px;
  object-fit: contain;
}
.ml-addr {
  overflow: hidden;
  margin:  0;
  font-size: 16px;
  color: #164387;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* 选中态：蓝色渐变卡 + 橙色定位标 + 白字 */
.ml-card.on {
  background: linear-gradient(180deg, #7AB7FF 0%, #2B76E8 100%);
  border-color: #EAF6FF;
  /* box-shadow: 0 4px 12px #2b76e84d; */
}
.ml-card.on .ml-row b,
.ml-card.on .ml-tel,
.ml-card.on .ml-addr {
  color: #ffffff;
}
.ml-card.on .ml-tel img {
  filter: brightness(0) invert(1);
}

.ml-note {
  margin: 18px 0;
  font-size: 13.5px;
  color: #5a85ad;
  text-align: center;
}

/* 底部：分页器已抽成公共组件 @/components/data-widgets/Pager.vue，
   这里只提供面板内边距与业务侧「共 N 户」文案样式 */
.ml-foot {
  padding: 10px 16px 14px;
}
.ml-total {
  font-size: 16px;
  font-weight: 700;
  color: #164387;
  white-space: nowrap;
}
.ml-total b {
  color: #2471f7;
}

/* 深色主题 */
body.dark .ml-search input,
body.dark .ml-search button {
  background: #0d3a6b;
  color: #d8ecff;
  box-shadow: none;
}
body.dark .ml-search svg {
  stroke: #7fd0ff;
}
body.dark .ml-card {
  background: #0d3a6b;
  box-shadow: inset 0 0 0 1px #1b5a93;
}
body.dark .ml-card.on {
  background: linear-gradient(100deg, #2e86d8, #0a4f8a);
  box-shadow: inset 0 0 0 1px #7fdbff;
}
body.dark .ml-row b,
body.dark .ml-addr,
body.dark .ml-total {
  color: #d8ecff;
}
body.dark .ml-addr,
body.dark .ml-note {
  color: #8fbee4;
}
body.dark .ml-tel,
body.dark .ml-total b {
  color: #7fd0ff;
}
</style>

<style>
/* body / footer 属于通用外壳组件，用全局选择器精确锁定本面板 */
#drawer .ml-body {
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
#drawer .sp-foot {
  border-top: 1px solid #ffffff99;
}
body.dark #drawer .sp-foot {
  border-top-color: #1b5a93;
}
</style>
