<template>
  <SidePanel
    ref="panelRef"
    :title="nameText"
    :overlay="overlay"
    body-class="fd-detail-body"
    :body-style="{
      '--sp-body-padding': '2px 16px 18px',
      '--panel-block-title-margin': '14px 0 9px',
    }"
    @close="emit('close')"
  >
      <BlockTitle title="基本信息" />
      <section class="fd-profile">
        <div class="fd-profile-main">
          <div class="fd-name-row">
            <b>{{ nameText }}</b>
            <span class="fd-tag">{{ typeText }}</span>
            <span v-if="telText" class="fd-tel">
              <svg viewBox="0 0 16 16" aria-hidden="true">
                <path
                  d="M5.4 2.6H3.5c-.5 0-.9.4-.9.9 0 5.8 4.7 10.5 10.5 10.5.5 0 .9-.4.9-.9v-1.9l-2.6-.8-1.2 1.4c-1.9-.8-3.4-2.3-4.2-4.2l1.4-1.2-.8-2.6z"
                />
              </svg>
              {{ telText }}
            </span>
          </div>
          <p class="fd-addr">{{ addrText }}</p>
        </div>
        <button
          v-if="heroSrc && !failed[heroSrc]"
          class="fd-hero"
          type="button"
          title="查看照片大图"
          @click="openPreview(heroSrc)"
        >
          <img :src="heroSrc" alt="养殖户照片" @error="markFailed(heroSrc)" />
          <span class="fd-hero-zoom" aria-hidden="true">
            <svg viewBox="0 0 16 16">
              <circle cx="7" cy="7" r="4.6" />
              <path d="M10.5 10.5 14 14M7 5v4M5 7h4" />
            </svg>
          </span>
        </button>
        <div v-else class="fd-avatar">{{ initial }}</div>
      </section>

      <div class="fd-stats">
        <button
          class="fd-stat is-pond"
          type="button"
          aria-label="查看塘口清单"
          @click="pondsOpen = true"
        >
          <span>塘口数量</span>
          <b>{{ pondCount }}<i>个</i></b>
        </button>
        <div class="fd-stat">
          <span>养殖面积</span>
          <b class="tone-green">{{ areaText }}<i>亩</i></b>
        </div>
        <div class="fd-stat">
          <span>网格数量</span>
          <b class="tone-orange">{{ cageText }}<i>个</i></b>
        </div>
      </div>

      <BlockTitle title="相关照片" />
      <section class="fd-photos">
        <div
          v-if="photoItems.length"
          ref="photoTrack"
          class="fd-photo-track"
          @scroll.passive="onPhotoScroll"
        >
          <template v-for="(src, i) in photoItems" :key="`${src}-${i}`">
            <button
              v-if="!failed[src]"
              class="fd-photo-cell"
              type="button"
              :title="`查看现场照片 ${i + 1}`"
              @click="openPreview(src)"
            >
              <img :src="src" :alt="`现场照片 ${i + 1}`" @error="markFailed(src)" />
            </button>
            <div v-else class="fd-photo-cell is-empty">
              <span>加载失败</span>
            </div>
          </template>
        </div>
        <div v-else class="fd-photo-empty">暂无现场照片</div>
        <div v-if="photoItems.length > 1" class="fd-dots">
          <button
            v-for="(_, i) in photoItems"
            :key="i"
            type="button"
            :class="{ on: photoActive === i }"
            :title="`第 ${i + 1} 张`"
            @click="scrollToPhoto(i)"
          ></button>
        </div>
      </section>

      <BlockTitle title="销售">
        <template #action>
          <button class="fd-link" type="button" @click="salesOpen = true">销售明细</button>
        </template>
      </BlockTitle>
      <div class="fd-sales">
        <div class="fd-sale">
          <img class="fd-ico" :src="saleAmountIcon" alt="" />
          <div class="fd-sale-main">
            <span>本年销量</span>
            <b>{{ sales.yearVolume }}<i>万元</i></b>
          </div>
        </div>
        <div class="fd-sale">
          <img class="fd-ico" :src="saleOrdersIcon" alt="" />
          <div class="fd-sale-main">
            <span>本年订单量</span>
            <b>{{ sales.yearOrders }}<i>笔</i></b>
          </div>
        </div>
        <div class="fd-sale">
          <img class="fd-ico" :src="salePrevVolumeIcon" alt="" />
          <div class="fd-sale-main">
            <span>往年销量</span>
            <b>{{ sales.prevVolume }}<i>万元</i></b>
          </div>
        </div>
        <div class="fd-sale">
          <img class="fd-ico" :src="salePrevOrdersIcon" alt="" />
          <div class="fd-sale-main">
            <span>往年订单量</span>
            <b>{{ sales.prevOrders }}<i>笔</i></b>
          </div>
        </div>
      </div>

      <BlockTitle title="溯源记录" />
      <div class="fd-tabs" role="tablist">
        <button
          v-for="item in TRACE_TABS"
          :key="item.k"
          type="button"
          role="tab"
          :aria-selected="traceTab === item.k"
          :class="{ on: traceTab === item.k }"
          @click="selectFarmerTrace(item.k)"
        >
          {{ item.n }}
        </button>
      </div>
      <div class="fd-timeline">
        <div
          v-for="(item, i) in farmerRowViews"
          :key="`${traceTab}-${i}`"
          class="fd-trace"
          :class="{ 'is-on': activeTrace === i, 'is-link': !!item.url }"
          role="button"
          tabindex="0"
          @click="onTraceClick(item, i)"
          @keydown.enter.prevent="onTraceClick(item, i)"
          @keydown.space.prevent="onTraceClick(item, i)"
        >
          <span
            class="fd-dot"
            :class="`is-${item.row.status || 'normal'}`"
            :title="item.row.statusText"
          ></span>
          <div class="fd-tr-top">
            <time>{{ item.row.date }}</time>
          </div>
          <div class="fd-tr-main">
            <span class="fd-chip">{{ item.row.type }}</span>
            <p>{{ item.row.content }}</p>
            <button
              v-if="item.url"
              class="fd-view"
              type="button"
              @click.stop="openTraceReport(item)"
            >
              查看
            </button>
          </div>
        </div>
        <p v-if="!farmerRowViews.length" class="fd-note">暂无相关记录</p>
        <button
          v-if="showTraceAll"
          class="fd-more"
          type="button"
          @click="traceAllOpen = true"
        >
          查看全部 {{ traceTotal }} 条 ›
        </button>
      </div>

    <template #after>
    <SalesDetailDialog
      v-if="farmer"
      :open="salesOpen"
      :farmer-id="farmer.id"
      :farmer-name="farmer.name"
      @close="salesOpen = false"
    />
    <PondListDialog
      v-if="farmer"
      :open="pondsOpen"
      :ponds="pondRefs || []"
      :state="pondState"
      :error="pondsError"
      :farmer-name="farmer.name"
      @close="pondsOpen = false"
      @locate="onPondLocate"
    />
    <ReportPreviewDialog
      :open="!!report"
      :url="report?.url || ''"
      :title="report?.title || ''"
      :code="report?.code || ''"
      @close="report = null"
    />
    <TraceListDialog
      :open="traceAllOpen"
      :title="traceAllTitle"
      :items="traceAllItems"
      :esc-suspended="!!report"
      @close="traceAllOpen = false"
      @preview="openTraceReport"
    />
    <!-- 照片灯箱：挂到 body，避免被抽屉的裁剪 / 层级影响。
         必须放在 #drawer 内部，让本组件保持单一根元素：根级 fragment + Teleport
         在 v-if 卸载/更新时锚点会失效，导致 insertBefore 报错。 -->
    <Teleport to="body">
      <div v-if="previewOpen" class="lightbox" @click.self="closePreview">
        <button
          ref="closeBtn"
          class="lb-close"
          type="button"
          title="关闭预览"
          @click="closePreview"
        >
          ×
        </button>
        <button
          class="lb-nav prev"
          type="button"
          title="上一张"
          :disabled="previewList.length < 2"
          @click.stop="stepPreview(-1)"
        >
          ‹
        </button>
        <div class="lb-stage">
          <img class="lb-img" :src="previewList[previewIndex]" alt="照片预览" />
        </div>
        <button
          class="lb-nav next"
          type="button"
          title="下一张"
          :disabled="previewList.length < 2"
          @click.stop="stepPreview(1)"
        >
          ›
        </button>
        <div class="lb-count">{{ previewIndex + 1 }} / {{ previewList.length }}</div>
      </div>
    </Teleport>
    </template>
  </SidePanel>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import type { FarmerPondRef, FarmerRecord } from '../types';
import { fetchFarmerSales, fetchFarmerTrace } from '@/api/modules/farmer-detail';
import type { FarmerSalesSummary, FarmerTraceRecord } from '../mock/farmerProfile';
import SalesDetailDialog from './SalesDetailDialog.vue';
import PondListDialog from './PondListDialog.vue';
import ReportPreviewDialog from './ReportPreviewDialog.vue';
import TraceListDialog from './TraceListDialog.vue';
import BlockTitle from '@/components/panel/BlockTitle.vue';
import SidePanel from '@/components/panel/SidePanel.vue';
import saleAmountIcon from '@/assets/image/farm/half-year-sales.png';
import saleOrdersIcon from '@/assets/image/farm/current-year-orders.png';
import salePrevVolumeIcon from '@/assets/image/farm/previous-years-sales.png';
import salePrevOrdersIcon from '@/assets/image/farm/previous-years-orders.png';

const props = defineProps<{
  /** 养殖户会员档案 */
  farmer?: FarmerRecord;
  /** 专题页：浮在右侧面板之上（贴 #chain-panel 定位） */
  overlay?: boolean;
}>();
const emit = defineEmits<{ close: []; 'pond-locate': [pond: FarmerPondRef] }>();

const farmer = computed(() => props.farmer);

const nameText = computed(() => farmer.value?.name || '—');
const typeText = computed(() => farmer.value?.type || '养殖户');
const addrText = computed(() => farmer.value?.addr || '暂无地址');
const telText = computed(() => farmer.value?.tel || '');
const initial = computed(() => nameText.value.slice(0, 1) || '鳝');

/** 塘口数量：接口清单的 total 优先，其次清单条数，最后退回地图点上的数量 */
const pondCount = computed(() => {
  const f = farmer.value;
  if (!f) return 0;
  if (f.pondsLoaded) return Number(f.pond) || f.ponds?.length || 0;
  return f.pond || f.ponds?.length || 0;
});

const pondRefs = computed(() => farmer.value?.ponds);
/** 未接入接口的演示数据没有 pondsState，按就绪展示已上图塘口 */
const pondState = computed<'loading' | 'ready' | 'error'>(() => farmer.value?.pondsState ?? 'ready');
const pondsError = computed(() => farmer.value?.pondsError ?? '');

const areaText = computed(() => Number(farmer.value?.area) || 0);
const cageText = computed(() => {
  const value = Number(farmer.value?.cage);
  return (Number.isFinite(value) ? value : 0).toLocaleString();
});

/* ---------- 弹框：销售明细 / 塘口清单 ---------- */
const salesOpen = ref(false);
const pondsOpen = ref(false);

function onPondLocate(pond: FarmerPondRef) {
  emit('pond-locate', pond);
}

/* ---------- 照片：主图 / 轮播 / 加载失败兜底 ---------- */
const failed = ref<Record<string, boolean>>({});
function markFailed(src: string) {
  failed.value = { ...failed.value, [src]: true };
}

const certSrc = computed(() => farmer.value?.certPhoto);
const photoItems = computed(() => farmer.value?.photos ?? []);

/** 主图：证件照优先，失败后回退第一张可用的现场照片 */
const heroSrc = computed(() => {
  if (certSrc.value && !failed.value[certSrc.value]) return certSrc.value;
  return photoItems.value.find(src => !failed.value[src]);
});

const photoTrack = ref<HTMLElement | null>(null);
const photoActive = ref(0);

/** 轮播与圆点联动：按当前滚动位置换算第一张可见照片 */
function onPhotoScroll(event: Event) {
  const el = event.currentTarget as HTMLElement | null;
  if (!el || !el.children.length) return;
  const step = (el.children[0] as HTMLElement).offsetWidth + 8;
  if (!step) return;
  photoActive.value = Math.min(
    el.children.length - 1,
    Math.max(0, Math.round(el.scrollLeft / step)),
  );
}

function scrollToPhoto(index: number) {
  const track = photoTrack.value;
  const cell = track?.children[index] as HTMLElement | undefined;
  if (!track || !cell) return;
  const left =
    cell.getBoundingClientRect().left - track.getBoundingClientRect().left + track.scrollLeft;
  track.scrollTo({ left, behavior: 'smooth' });
  photoActive.value = index;
}

/* ---------- 照片预览灯箱 ---------- */
const panelRef = ref<InstanceType<typeof SidePanel> | null>(null);
const closeBtn = ref<HTMLButtonElement | null>(null);
const previewOpen = ref(false);
const previewList = ref<string[]>([]);
const previewIndex = ref(0);
/** 记录触发预览的元素，关闭后把焦点还回该缩略图（仍在抽屉内） */
let lastFocus: HTMLElement | null = null;

/** 可预览图片：证件照在前，现场照片依次在后；已加载失败的地址不参与切换 */
const availablePhotos = computed(() => {
  const list: string[] = [];
  const push = (src?: string) => {
    if (src && !failed.value[src] && !list.includes(src)) list.push(src);
  };
  push(certSrc.value);
  for (const src of photoItems.value) push(src);
  return list;
});

function openPreview(src: string) {
  const list = availablePhotos.value;
  const index = list.indexOf(src);
  if (index < 0) return;
  previewList.value = list;
  previewIndex.value = index;
  lastFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  previewOpen.value = true;
  void nextTick(() => closeBtn.value?.focus());
}

function closePreview() {
  previewOpen.value = false;
  const target = lastFocus;
  lastFocus = null;
  void nextTick(() => {
    if (target?.isConnected) target.focus();
    else panelRef.value?.focus();
  });
}

function stepPreview(delta: number) {
  const total = previewList.value.length;
  if (total < 2) return;
  previewIndex.value = (previewIndex.value + delta + total) % total;
}

function onPreviewKey(event: KeyboardEvent) {
  if (!previewOpen.value) return;
  if (event.key === 'Escape') {
    event.preventDefault();
    closePreview();
  } else if (event.key === 'ArrowLeft') {
    event.preventDefault();
    stepPreview(-1);
  } else if (event.key === 'ArrowRight') {
    event.preventDefault();
    stepPreview(1);
  }
}
onMounted(() => window.addEventListener('keydown', onPreviewKey));
onBeforeUnmount(() => {
  window.removeEventListener('keydown', onPreviewKey);
});

/* ---------- 溯源记录 ---------- */
type TraceKey = 'breed' | 'cert' | 'market' | 'pond' | 'water';
const TRACE_TABS: Array<{ k: TraceKey; n: string }> = [
  { k: 'breed', n: '养殖记录' },
  { k: 'cert', n: '承诺达标合格证' },
  { k: 'market', n: '入市检测' },
  { k: 'pond', n: '塘口检测' },
  { k: 'water', n: '水质监测' },
];

const traceTab = ref<TraceKey>('breed');
const activeTrace = ref(0);

/* ---------- 销售 / 溯源数据（真实接口优先，失败回退本地 mock） ---------- */
const sales = ref<FarmerSalesSummary>({
  yearVolume: 0,
  yearOrders: 0,
  prevVolume: 0,
  prevOrders: 0,
});
const farmerRows = ref<FarmerTraceRecord[]>([]);
/** 页签快速切换时丢弃过期响应 */
let traceSeq = 0;

async function loadFarmerSales() {
  const id = farmer.value?.id;
  if (!id) return;
  sales.value = await fetchFarmerSales(id);
}

async function loadFarmerTrace() {
  const id = farmer.value?.id;
  if (!id) {
    farmerRows.value = [];
    return;
  }
  const seq = ++traceSeq;
  const list = await fetchFarmerTrace(id, traceTab.value);
  if (seq === traceSeq) {
    farmerRows.value = list;
    activeTrace.value = 0;
  }
}

function selectFarmerTrace(key: TraceKey) {
  if (traceTab.value === key) return;
  traceTab.value = key;
  activeTrace.value = 0;
  traceAllOpen.value = false;
  void loadFarmerTrace();
}

/** 报告地址：养殖记录 / 水质监测没有报告页；缺主键时返回空串，模板降级为纯文本 */
const REPORT_BASE = 'https://admin.xiantaohuangshan.com/reports';

function traceReportUrl(row: FarmerTraceRecord): string {
  if (traceTab.value === 'cert') {
    return row.number ? `${REPORT_BASE}/cndbhgz?number=${encodeURIComponent(row.number)}` : '';
  }
  if (traceTab.value === 'market' || traceTab.value === 'pond') {
    return row.id ? `${REPORT_BASE}/jc?id=${encodeURIComponent(row.id)}` : '';
  }
  return '';
}

function traceReportCode(row: FarmerTraceRecord): string {
  if (traceTab.value === 'cert') return row.number ?? '';
  if (traceTab.value === 'market' || traceTab.value === 'pond') return row.id ?? '';
  return '';
}

/** 按日期倒序，抽屉只展示最近 5 条，完整列表进弹框 */
const DRAWER_TRACE_LIMIT = 5;

type TraceRowView = { row: FarmerTraceRecord; url: string; code: string };

const farmerRowsSorted = computed(() =>
  [...farmerRows.value].sort((a, b) => (b.date || '').localeCompare(a.date || '')),
);
const traceTotal = computed(() => farmerRowsSorted.value.length);
const showTraceAll = computed(() => traceTotal.value > DRAWER_TRACE_LIMIT);

function toTraceView(row: FarmerTraceRecord): TraceRowView {
  return { row, url: traceReportUrl(row), code: traceReportCode(row) };
}

const farmerRowViews = computed(() =>
  farmerRowsSorted.value.slice(0, DRAWER_TRACE_LIMIT).map(toTraceView),
);

/** 溯源全部记录弹框 */
const traceAllOpen = ref(false);
const traceAllTitle = computed(() => TRACE_TABS.find(t => t.k === traceTab.value)?.n ?? '溯源记录');
const traceAllItems = computed(() => farmerRowsSorted.value.map(toTraceView));

/** 站内报告预览弹框：点击记录在弹框内加载，不跳转页面 */
const report = ref<{ url: string; title: string; code: string } | null>(null);

function openTraceReport(item: TraceRowView) {
  if (!item.url) return;
  report.value = {
    url: item.url,
    title: traceAllTitle.value,
    code: item.code,
  };
}

/** 点击记录：选中高亮；有报告地址时同步打开预览 */
function onTraceClick(item: TraceRowView, index: number) {
  activeTrace.value = index;
  if (item.url) openTraceReport(item);
}

watch(
  () => props.farmer?.id,
  () => {
    failed.value = {};
    previewOpen.value = false;
    salesOpen.value = false;
    pondsOpen.value = false;
    report.value = null;
    traceAllOpen.value = false;
    traceTab.value = 'breed';
    activeTrace.value = 0;
    photoActive.value = 0;
    void loadFarmerSales();
    void loadFarmerTrace();
  },
  { immediate: true },
);
</script>

<style scoped>
/* 面板外壳（背景 / 头部 / 滚动区）已抽到 @/components/panel/SidePanel.vue，
   这里只保留会员详情内容样式；body 的间距通过 bodyStyle 注入。 */

/* ---------- 基本信息 ---------- */
.fd-profile {
  display: flex;
  align-items: stretch;
  gap: 10px;
  padding: 15px;
  border-radius: 4px;
  background: linear-gradient(91.86deg, rgba(254, 254, 255, 0.88) -10.11%, rgba(220, 238, 255, 0.78) 107.13%);

}
.fd-profile-main {
  display: flex;
  flex: 1;
  flex-direction: column;
  justify-content: center;
  gap: 9px;
  min-width: 0;
}
.fd-name-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 7px;
}
.fd-name-row b {
  font-size: 20px;
  line-height: 26px;
  font-weight: 800;
  letter-spacing: 0.5px;
  color: #174387;
}
.fd-tag {
  flex: none;
  padding: 0 9px;
  border-radius: 999px;
  background: linear-gradient(180deg, #ff6f6f, #ef4b4b);
  font-size: 12px;
  font-weight: 700;
  line-height: 21px;
  color: #fff;
  box-shadow: 0 2px 6px #ef4b4b38;
}
.fd-tel {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  font-size: 14.5px;
  font-weight: 700;
  letter-spacing: 0.2px;
  color: #2471f7;
}
.fd-tel svg {
  width: 13px;
  height: 13px;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.7;
  stroke-linecap: round;
  stroke-linejoin: round;
}
.fd-addr {
  margin: 0;
  font-size: 14.5px;
  line-height: 20px;
  color: #3a6692;
}
.fd-hero {
  position: relative;
  flex: none;
  width: 76px;
  height: 92px;
  padding: 0;
  overflow: hidden;
  border: 0;
  border-radius: 6px;
  background: #dcebf9;
  box-shadow: 0 3px 8px #2b7cc433;
  cursor: zoom-in;
}
.fd-hero img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.fd-hero:focus-visible {
  outline: 2px solid #2471f7;
  outline-offset: 1px;
}
.fd-hero-zoom {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  padding-bottom: 4px;
  background: linear-gradient(#04121f00 55%, #04121f99);
  opacity: 0;
  transition: opacity 0.15s;
}
.fd-hero-zoom svg {
  width: 15px;
  height: 15px;
  fill: none;
  stroke: #fff;
  stroke-width: 1.3;
  stroke-linecap: round;
}
.fd-hero:hover .fd-hero-zoom,
.fd-hero:focus-visible .fd-hero-zoom {
  opacity: 1;
}
.fd-avatar {
  display: grid;
  flex: none;
  place-items: center;
  width: 76px;
  height: 92px;
  border-radius: 6px;
  background: linear-gradient(135deg, #8fc8f8, #4a8ee0);
  font-size: 26px;
  font-weight: 800;
  color: #fff;
}

/* ---------- 三项指标 ---------- */
.fd-stats {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 9px;
  margin-top: 10px;
}
.fd-stat {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 10px 11px 11px;
  border: 0;
  border-radius: 8px;
  background: linear-gradient(91.86deg, rgba(254, 254, 255, 0.88) -10.11%, rgba(220, 238, 255, 0.78) 107.13%);
  box-shadow: 0 4px 10px #2b7cc41c, inset 0 -2px 0 #bfe6ffb3;
  font: inherit;
  text-align: left;
  color: inherit;
}
.fd-stat > span {
  font-size: 13.5px;
  line-height: 18px;
  font-weight: 800;
  color: #174387;
}
.fd-stat > b {
  display: flex;
  align-items: baseline;
  gap: 2px;
  font-family: Bebas, 'Microsoft YaHei', sans-serif;
  font-size: 26px;
  line-height: 28px;
  font-weight: 400;
  letter-spacing: 0.5px;
  color: #2471f7;
}
.fd-stat > b i {
  font-family: 'Microsoft YaHei', 'PingFang SC', sans-serif;
  font-size: 13px;
  font-style: normal;
  font-weight: 700;
  letter-spacing: 0;
  color: #174387;
}
.fd-stat > b.tone-green {
  color: #11ca15;
}
.fd-stat > b.tone-orange {
  color: #ff7b02;
}
button.fd-stat {
  cursor: pointer;
  transition: transform 0.15s, box-shadow 0.15s;
}
button.fd-stat:hover {
  transform: translateY(-1px);
  box-shadow: 0 7px 14px #2b7cc42e, inset 0 -2px 0 #bfe6ffb3;
}
button.fd-stat:focus-visible {
  outline: 2px solid #2471f7;
  outline-offset: 1px;
}

/* ---------- 相关照片 ---------- */
.fd-photos {
  padding: 10px 10px 7px;
  border-radius: 9px;
  background: linear-gradient(155deg, #ffffff 0%, #f2faff 58%, #e9f5ff 100%);
  box-shadow: 0 4px 12px #2b7cc41c, inset 0 0 0 1px #ffffff;
}
.fd-photo-track {
  display: flex;
  gap: 8px;
  overflow-x: auto;
  scroll-snap-type: x mandatory;
  scrollbar-width: none;
}
.fd-photo-track::-webkit-scrollbar {
  display: none;
}
.fd-photo-cell {
  flex: 0 0 calc((100% - 16px) / 3);
  padding: 0;
  border: 0;
  background: none;
  font: inherit;
  text-align: center;
  scroll-snap-align: start;
  cursor: zoom-in;
}
.fd-photo-cell img {
  display: block;
  width: 100%;
  aspect-ratio: 4 / 3;
  border-radius: 5px;
  background: #dcebf9;
  object-fit: cover;
  box-shadow: 0 2px 6px #2b7cc426;
}
.fd-photo-cell.is-empty {
  display: grid;
  place-items: center;
  aspect-ratio: 4 / 3;
  border-radius: 5px;
  background: #eaf4fd;
  font-size: 12px;
  color: #729ec7;
  cursor: default;
}
.fd-photo-empty {
  display: grid;
  place-items: center;
  min-height: 96px;
  font-size: 13px;
  color: #729ec7;
}
.fd-dots {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  padding: 7px 0 2px;
}
.fd-dots button {
  width: 6px;
  height: 6px;
  padding: 0;
  border: 0;
  border-radius: 999px;
  background: #b6d7f4;
  cursor: pointer;
  transition: width 0.2s, background 0.2s;
}
.fd-dots button.on {
  width: 16px;
  background: #2471f7;
}

/* ---------- 销售 ---------- */
.fd-link {
  flex: none;
  margin-left: auto;
  padding: 4px 12px;
  border: 1px solid #cfe5f9;
  border-radius: 5px;
  background: #ffffffd9;
  font-size: 13px;
  font-weight: 700;
  line-height: 18px;
  color: #2471f7;
  box-shadow: 0 2px 6px #2b7cc41a;
  cursor: pointer;
}
.fd-link:hover {
  border-color: #7fb4f8;
  color: #0a4f8a;
}
.fd-sales {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 9px;
}
.fd-sale {
  display: flex;
  align-items: center;
  gap: 9px;
  padding: 10px 9px;
  border-radius: 8px;
  background: linear-gradient(155deg, #ffffff 0%, #f2faff 56%, #e9f5ff 100%);
  box-shadow: 0 4px 10px #2b7cc41c, inset 0 -2px 0 #bfe6ffb3;
}
.fd-sale-main {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}
.fd-sale-main span {
  overflow: hidden;
  font-size: 13px;
  font-weight: 800;
  line-height: 17px;
  color: #174387;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.fd-sale-main b {
  display: flex;
  align-items: baseline;
  gap: 2px;
  font-family: Bebas, 'Microsoft YaHei', sans-serif;
  font-size: 22px;
  font-weight: 400;
  line-height: 25px;
  letter-spacing: 0.5px;
  color: #2471f7;
  white-space: nowrap;
}
.fd-sale-main b i {
  font-family: 'Microsoft YaHei', 'PingFang SC', sans-serif;
  font-size: 12px;
  font-style: normal;
  font-weight: 700;
  letter-spacing: 0;
  color: #174387;
}
.fd-ico {
  display: block;
  flex: none;
  width: 40px;
  height: 40px;
  object-fit: contain;
}

/* ---------- 溯源页签：白卡分段 + 选中蓝渐变 + 底部黄条（对齐数据图页签） ---------- */
.fd-tabs {
  display: flex;
  gap: 3px;
  padding: 1px 0 2px;
  overflow-x: auto;
  scrollbar-width: none;
}
.fd-tabs::-webkit-scrollbar {
  display: none;
}
.fd-tabs button {
  position: relative;
  flex: 1 1 auto;
  min-width: 0;
  height: 34px;
  padding: 0 5px;
  border: 1px solid #ffffffd9;
  border-radius: 4px;
  background: linear-gradient(180deg, #ffffff 0%, #cfe7f9 100%);
  font-size: 12.5px;
  font-weight: 700;
  line-height: 32px;
  color: #174387;
  white-space: nowrap;
  cursor: pointer;
}
.fd-tabs button:hover {
  color: #2471f7;
  background: linear-gradient(180deg, #ffffff 0%, #dcefff 100%);
}
.fd-tabs button.on {
  z-index: 1;
  border-color: #317ae9;
  background: linear-gradient(180deg, #77b5fe 0%, #317ae9 100%);
  color: #fff;
  box-shadow: 0 2px 6px #317ae94d;
}
.fd-tabs button.on::after {
  content: '';
  position: absolute;
  right: 0;
  bottom: 0;
  left: 0;
  height: 3px;
  border-radius: 0 0 3px 3px;
  background: #ffad02;
}

/* ---------- 溯源记录列表：无外框卡片 + 左侧时间线（对齐设计稿） ---------- */
.fd-timeline {
  display: flex;
  flex-direction: column;
  margin-top: 8px;
  overflow: visible;
}
.fd-trace {
  position: relative;
  padding: 12px 10px 12px 30px;
  border: 1px solid #ffffffd9;
  border-radius: 4px;
  background: linear-gradient(180deg, #ffffffb8 0%, #dbeefd8c 100%);
  cursor: pointer;
  transition: background 0.16s;
}
.fd-trace + .fd-trace {
  margin-top: 10px;
}
/* 时间线竖线：从当前圆点下方连到下一行 */
.fd-trace::before {
  content: '';
  position: absolute;
  top: 26px;
  bottom: -10px;
  left: 15px;
  width: 1.5px;
  background: linear-gradient(180deg, #bcd8f6, #7faadc);
  transform: translateX(-50%);
}
.fd-trace:last-of-type::before {
  display: none;
}
.fd-trace:not(.is-on):hover {
  background: linear-gradient(180deg, #ffffffd9 0%, #e4f2fecc 100%);
}
.fd-trace:focus-visible {
  z-index: 1;
  outline: 2px solid #2471f7;
  outline-offset: -2px;
}
.fd-dot {
  position: absolute;
  top: 22px;
  left: 15px;
  z-index: 1;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #11ca15;
  transform: translate(-50%, -50%);
}
.fd-dot.is-warn {
  background: #f0a020;
}
.fd-dot.is-alert {
  background: #ef4444;
}
.fd-tr-top {
  display: flex;
  align-items: center;
}
.fd-tr-top time {
  font-family: 'Microsoft YaHei', 'PingFang SC', sans-serif;
  font-size: 15px;
  font-weight: 700;
  line-height: 20px;
  letter-spacing: 0.3px;
  color: #174387;
}
.fd-tr-main {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  min-height: 23px;
  margin-top: 6px;
}
.fd-chip {
  flex: none;
  height: 23px;
  padding: 0 9px;
  border-radius: 999px;
  background: #11ca15;
  font-size: 12.5px;
  font-weight: 700;
  line-height: 23px;
  color: #fff;
  white-space: nowrap;
}
.fd-tr-main p {
  flex: 1;
  min-width: 0;
  margin: 0;
  font-size: 14px;
  line-height: 20px;
  color: #174387;
}
.fd-view {
  flex: none;
  height: 24px;
  margin-left: auto;
  padding: 0 10px;
  border: 1px solid #2471f7;
  border-radius: 4px;
  background: transparent;
  font-size: 12.5px;
  line-height: 22px;
  color: #2471f7;
  white-space: nowrap;
  cursor: pointer;
}
.fd-view:hover {
  background: #2471f71a;
}
.fd-trace.is-on {
  border-color: #ffffffb3;
  background: linear-gradient(180deg, #77b5fe 0%, #317ae9 100%);
  box-shadow: inset 0 -3px 0 #ffad02;
}
.fd-trace.is-on .fd-dot {
  background: #f5453c;
}
.fd-trace.is-on time,
.fd-trace.is-on .fd-tr-main p {
  color: #fff;
}
.fd-trace.is-on .fd-view {
  border-color: #ffffffd9;
  background: transparent;
  color: #fff;
}
.fd-trace.is-on .fd-view:hover {
  background: #ffffff26;
}
.fd-note {
  margin: 8px 0;
  font-size: 13px;
  color: #5a85ad;
  text-align: center;
}
.fd-more {
  align-self: center;
  margin-top: 2px;
  padding: 5px 14px;
  border: 1px solid #d9ecfb;
  border-radius: 999px;
  background: #ffffffb3;
  font-size: 12.5px;
  line-height: 18px;
  color: #2471f7;
  cursor: pointer;
}
.fd-more:hover {
  border-color: #7fb4f8;
}

/* ---------- 照片灯箱（保持全屏预览） ---------- */
.lightbox {
  position: fixed;
  inset: 0;
  z-index: 3000;
  overflow: hidden;
  background: #04121fd9;
  backdrop-filter: blur(3px);
}
.lb-stage {
  position: absolute;
  inset: 56px 76px;
  display: flex;
  align-items: center;
  justify-content: center;
  min-width: 0;
  min-height: 0;
  pointer-events: none;
}
.lb-img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: contain;
  pointer-events: auto;
}
.lb-close {
  position: absolute;
  top: 18px;
  right: 22px;
  width: 36px;
  height: 36px;
  border: 1px solid #ffffff55;
  border-radius: 50%;
  background: #0a4f8acc;
  font-size: 22px;
  line-height: 1;
  color: #fff;
  cursor: pointer;
}
.lb-close:hover {
  background: var(--teal);
}
.lb-nav {
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  width: 40px;
  height: 64px;
  border: 1px solid #ffffff44;
  background: #0a4f8acc;
  font-size: 26px;
  line-height: 1;
  color: #fff;
  cursor: pointer;
}
.lb-nav:hover:not(:disabled) {
  background: var(--teal);
}
.lb-nav:disabled {
  opacity: 0.3;
  cursor: default;
}
.lb-nav.prev {
  left: 16px;
}
.lb-nav.next {
  right: 16px;
}
.lb-count {
  position: absolute;
  bottom: 18px;
  left: 50%;
  transform: translateX(-50%);
  padding: 2px 10px;
  border: 1px solid #ffffff33;
  background: #04121f99;
  font-family: Bebas;
  font-size: 16px;
  letter-spacing: 1px;
  color: #d6f0ff;
}
</style>

<!-- 非 scoped：滚动区属于通用外壳组件，需通过全局选择器覆写；深色主题同理 -->
<style>
/* 首个小节标题紧贴面板头部（其余小节统一 14px 上间距） */
#drawer .fd-detail-body > .panel-block-title:first-child {
  --panel-block-title-margin: 6px 0 9px;
}

body.dark #drawer .fd-profile,
body.dark #drawer .fd-photos,
body.dark #drawer .fd-sale {
  background: linear-gradient(155deg, #0d3a6b, #082646);
  box-shadow: 0 4px 12px #00000033, inset 0 0 0 1px #1b5a93;
}
body.dark #drawer .fd-stat {
  background: linear-gradient(#0b2e57dd, #082646cc);
  box-shadow: 0 4px 12px #00000033, inset 0 0 0 1px #1b5a93;
}
body.dark #drawer .fd-profile {
  border-radius: 9px;
}
body.dark #drawer .fd-name-row b,
body.dark #drawer .fd-stat > span,
body.dark #drawer .fd-stat > b i,
body.dark #drawer .fd-sale-main span,
body.dark #drawer .fd-sale-main b i,
body.dark #drawer .fd-tr-top time {
  color: #d8ecff;
}
body.dark #drawer .fd-addr,
body.dark #drawer .fd-tr-main p {
  color: #8fbee4;
}
body.dark #drawer .fd-stat > b {
  color: #4fc3f7;
}
body.dark #drawer .fd-stat > b.tone-green {
  color: #37d39a;
}
body.dark #drawer .fd-stat > b.tone-orange {
  color: #ffb84d;
}
body.dark #drawer .fd-sale-main b {
  color: #4fc3f7;
}
body.dark #drawer .fd-link,
body.dark #drawer .fd-dots button.on,
body.dark #drawer .fd-more {
  color: #7fd0ff;
}
body.dark #drawer .fd-photo-cell.is-empty,
body.dark #drawer .fd-photo-empty,
body.dark #drawer .fd-note {
  color: #8fbee4;
}
body.dark #drawer .fd-link {
  border-color: #1b5a93;
  background: #0d3a6b;
  box-shadow: none;
}
body.dark #drawer .fd-tabs button {
  border-color: #1b5a93;
  background: linear-gradient(180deg, #0d3a6b, #0a2a52);
  color: #bfe7ff;
}
body.dark #drawer .fd-tabs button:hover {
  color: #eaf7ff;
  background: linear-gradient(180deg, #12508b, #0d3a6b);
}
body.dark #drawer .fd-tabs button.on {
  border-color: #7fdbff;
  background: linear-gradient(#2e86d8, #0a4f8a);
  color: #fff;
}
body.dark #drawer .fd-timeline {
  border: 0;
  background: transparent;
}
body.dark #drawer .fd-trace:not(.is-on) {
  border-color: #1b5a93;
  background: linear-gradient(180deg, #0f3a66cc, #0a2a52b3);
}
body.dark #drawer .fd-trace:not(.is-on):hover {
  background: linear-gradient(180deg, #14456fcc, #0d335fb3);
}
body.dark #drawer .fd-trace.is-on {
  border-color: #7fdbff;
  background: linear-gradient(#2e86d8, #0a4f8a);
  box-shadow: inset 0 -3px 0 #ffad02;
}
body.dark #drawer .fd-trace.is-on .fd-tr-top time,
body.dark #drawer .fd-trace.is-on .fd-tr-main p {
  color: #fff;
}
body.dark #drawer .fd-trace::before {
  background: linear-gradient(180deg, #2a6aa0, #4b8fc9);
}
body.dark #drawer .fd-chip {
  background: #11ca15;
}
body.dark #drawer .fd-view {
  border-color: #3f7fb8;
  background: transparent;
  color: #7fd0ff;
}
body.dark #drawer .fd-view:hover {
  background: #7fd0ff1f;
}
body.dark #drawer .fd-dot {
  box-shadow: 0 0 0 2px #0b2e57;
}
body.dark #drawer .fd-trace.is-on .fd-dot {
  background: #f5453c;
  box-shadow: 0 0 0 2px #ffffff33;
}
body.dark #drawer .fd-avatar {
  background: linear-gradient(135deg, #2f7fbf, #0d3a6b);
}
</style>
