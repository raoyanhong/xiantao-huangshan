<template>
  <div id="drawer" ref="drawerEl" :class="{ 'cp-drawer-overlay': overlay }" tabindex="-1">
    <div class="drawer-head">
      <button class="x" type="button" title="关闭" @click="emit('close')">×</button>
      <h2>{{ nameText }}</h2>
      <p>{{ subtitle }}</p>
    </div>

    <div class="drawer-body">
      <div class="farm-hero">
        <div class="fl">
          <b>{{ nameText }}<span class="tag">{{ typeText }}</span></b>
          <em>{{ addrText }}</em>
        </div>
        <button
          v-if="isFarmer && certSrc && !failed[certSrc]"
          class="hero-cert"
          type="button"
          title="查看证件照大图"
          @click="openPreview(certSrc)"
        >
          <img :src="certSrc" alt="证件照" @error="markFailed(certSrc)" />
          <span class="hero-zoom" aria-hidden="true">
            <svg viewBox="0 0 16 16">
              <circle cx="7" cy="7" r="4.6" />
              <path d="M10.5 10.5 14 14M7 5v4M5 7h4" />
            </svg>
          </span>
        </button>
        <div v-else class="avatar">{{ initial }}</div>
      </div>

      <div class="farm-grid">
        <button
          v-if="isFarmer"
          class="pond-cell"
          type="button"
          aria-label="查看塘口清单"
          @click="pondsOpen = true"
        >
          <span>塘口数量</span>
          <b>{{ pondCount }}<i>个</i></b>
        </button>
        <div v-else><span>塘口数量</span><b>{{ pondCount }}<i>个</i></b></div>
        <div><span>养殖面积</span><b>{{ areaText }}<i>亩</i></b></div>
        <div><span>网箱数量</span><b>{{ cageText }}<i>个</i></b></div>
        <div v-if="isFarmer"><span>塘口销量</span><b class="none">暂无数据</b></div>
        <div v-else><span>待售网箱</span><b>{{ saleText }}<i>个</i></b></div>
      </div>

      <div class="farm-contact"><span>联系信息</span><b>{{ nameText }}</b><em>{{ telText || '—' }}</em></div>

      <template v-if="isFarmer">
        <h3 class="drawer-h3">相关照片</h3>
        <div class="photo-wall">
          <template v-for="(src, i) in visiblePhotos" :key="`${src}-${i}`">
            <button
              v-if="!failed[src]"
              class="wall-cell"
              type="button"
              :title="`查看现场照片 ${i + 1}`"
              @click="openPreview(src)"
            >
              <img :src="src" :alt="`现场照片 ${i + 1}`" @error="markFailed(src)" />
              <span
                v-if="hiddenCount > 0 && i === visiblePhotos.length - 1"
                class="more-mask"
              >
                +{{ hiddenCount }}
              </span>
            </button>
            <div v-else class="wall-cell is-empty">
              <span class="wall-note">加载失败</span>
            </div>
          </template>

          <div v-if="!photoItems.length" class="wall-cell empty-photos">
            <span class="wall-note">暂无现场照片</span>
          </div>
        </div>

        <h3 class="drawer-h3 drawer-h3-line">
          销售
          <button class="sales-more" type="button" @click="salesOpen = true">销售明细 ›</button>
        </h3>
        <div class="farm-sales sales-grid">
          <div><span>本年销量</span><b>¥{{ sales.yearVolume }}<i>万元</i></b></div>
          <div><span>本年订单量</span><b>{{ sales.yearOrders }}<i>笔</i></b></div>
          <div><span>往年销量</span><b>¥{{ sales.prevVolume }}<i>万元</i></b></div>
          <div><span>往年订单量</span><b>{{ sales.prevOrders }}<i>笔</i></b></div>
        </div>

        <h3 class="drawer-h3 drawer-h3-line">溯源记录</h3>
        <div class="trace-block">
          <div class="trace-tabs">
            <button
              v-for="item in TRACE_TABS"
              :key="item.k"
              type="button"
              :class="{ on: traceTab === item.k }"
              @click="selectFarmerTrace(item.k)"
            >
              {{ item.n }}
            </button>
          </div>
          <div
            v-for="(item, i) in farmerRowViews"
            :key="`${traceTab}-${i}`"
            class="trace-row"
            :class="{ 'is-link': !!item.url }"
            :role="item.url ? 'button' : undefined"
            :tabindex="item.url ? 0 : undefined"
            @click="item.url && openTraceReport(item)"
            @keydown.enter.prevent="item.url && openTraceReport(item)"
            @keydown.space.prevent="item.url && openTraceReport(item)"
          >
            <div class="tr-top">
              <span class="tr-ic" aria-hidden="true">
                <svg viewBox="0 0 16 16">
                  <circle cx="8" cy="8" r="6.3" />
                  <path d="M8 4.5V8l2.5 1.6" />
                </svg>
              </span>
              <span class="tr-date">{{ item.row.date }}</span>
              <i
                class="tr-dot"
                :class="`is-${item.row.status || 'normal'}`"
                :title="item.row.statusText"
              ></i>
            </div>
            <div class="tr-body">
              <b>{{ item.row.type }}</b>
              <span>{{ item.row.content }}</span>
              <em v-if="item.url" class="tr-link" aria-hidden="true">查看 ›</em>
            </div>
          </div>
          <button
            v-if="showTraceAll"
            class="trace-more"
            type="button"
            @click="traceAllOpen = true"
          >
            查看全部 {{ traceTotal }} 条 ›
          </button>
        </div>
      </template>

      <template v-else>
        <div class="farm-sales">
          <div><span>本年销量</span><b>¥{{ farm?.sales.yearVolume }}<i>万元</i></b></div>
          <div><span>本年订单量</span><b>{{ farm?.sales.yearOrders }}<i>笔</i></b></div>
          <div><span>往年销量</span><b>¥{{ farm?.sales.prevVolume }}<i>万元</i></b></div>
          <div><span>往年订单量</span><b>{{ farm?.sales.prevOrders }}<i>笔</i></b></div>
        </div>
        <div class="farm-contact"><span>销售渠道</span><b>鲜活批发 · 加工企业订单</b></div>
        <div class="farm-contact"><span>备案编号</span><b>{{ farm?.no }}</b></div>
        <div class="rule"></div>

        <div class="drawer-trace">
          <h3 class="drawer-h3">溯源记录</h3>
          <div class="trace-tabs drawer-subtabs">
            <button
              v-for="item in TRACE_TABS"
              :key="item.k"
              type="button"
              :class="{ on: traceTab === item.k }"
              @click="traceTab = item.k"
            >
              {{ item.n }}
            </button>
          </div>
          <div v-for="(row, i) in rows" :key="i" class="trace-row">
            <div class="tr-top">
              <span class="tr-ic">✎</span>
              <span class="tr-date">{{ row[0] }}</span>
              <i class="tr-dot"></i>
              <span v-if="row[2]" class="tr-badge">{{ row[2] }}</span>
            </div>
            <div class="tr-body"><b>{{ row[1] }}</b><span>{{ row[3] }}</span></div>
          </div>
        </div>
      </template>
    </div>

    <SalesDetailDialog
      v-if="isFarmer && farmer"
      :open="salesOpen"
      :farmer-id="farmer.id"
      :farmer-name="farmer.name"
      @close="salesOpen = false"
    />
    <PondListDialog
      v-if="isFarmer && farmer"
      :open="pondsOpen"
      :ponds="pondRefs || []"
      :state="pondState"
      :error="pondsError"
      :farmer-name="farmer.name"
      @close="pondsOpen = false"
      @locate="onPondLocate"
    />
    <ReportPreviewDialog
      v-if="isFarmer"
      :open="!!report"
      :url="report?.url || ''"
      :title="report?.title || ''"
      :code="report?.code || ''"
      @close="report = null"
    />
    <TraceListDialog
      v-if="isFarmer"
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
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import type { FarmRecord, FarmerPondRef, FarmerRecord } from '../types';
import { fetchFarmerSales, fetchFarmerTrace } from '@/api/modules/farmer-detail';
import type { FarmerSalesSummary, FarmerTraceRecord } from '../mock/farmerProfile';
import SalesDetailDialog from './SalesDetailDialog.vue';
import PondListDialog from './PondListDialog.vue';
import ReportPreviewDialog from './ReportPreviewDialog.vue';
import TraceListDialog from './TraceListDialog.vue';

const props = withDefaults(
  defineProps<{
    /** farm：9 片养殖范围档案；farmer：养殖户会员档案（共用同一抽屉容器） */
    mode?: 'farm' | 'farmer';
    farm?: FarmRecord;
    farmer?: FarmerRecord;
    /** 专题页：浮在右侧面板之上（贴 #chain-panel 定位） */
    overlay?: boolean;
  }>(),
  { mode: 'farm' },
);
const emit = defineEmits<{ close: []; 'pond-locate': [pond: FarmerPondRef] }>();

const isFarmer = computed(() => props.mode === 'farmer');
const farmer = computed(() => props.farmer);
const farm = computed(() => props.farm);

const nameText = computed(() => (isFarmer.value ? farmer.value?.name : farm.value?.name) || '—');
const typeText = computed(() => (isFarmer.value ? farmer.value?.type : farm.value?.type) || '未分类');
const townText = computed(() => (isFarmer.value ? farmer.value?.town : farm.value?.town) || '');
const addrText = computed(() => (isFarmer.value ? farmer.value?.addr : farm.value?.addr) || '暂无地址');
const telText = computed(() => (isFarmer.value ? farmer.value?.tel : farm.value?.tel) || '');
const initial = computed(() => nameText.value.slice(0, 1) || '鳝');

const subtitle = computed(() => {
  if (isFarmer.value) {
    const head = [townText.value, typeText.value].filter(Boolean).join(' · ');
    return head ? `${head} ｜ 养殖户档案` : '养殖户档案';
  }
  return `${farm.value?.town} · ${farm.value?.type} ｜ 养殖范围档案 ｜ 更新 ${farm.value?.updatedAt}`;
});

/** 塘口数量：接口清单的 total 优先，其次清单条数，最后退回地图点上的数量 */
const pondCount = computed(() => {
  if (!isFarmer.value) return Number(farm.value?.pond) || 0;
  const f = farmer.value;
  if (!f) return 0;
  if (f.pondsLoaded) return Number(f.pond) || f.ponds?.length || 0;
  return f.pond || f.ponds?.length || 0;
});

const pondRefs = computed(() => farmer.value?.ponds);
/** 未接入接口的演示数据没有 pondsState，按就绪展示已上图塘口 */
const pondState = computed<'loading' | 'ready' | 'error'>(() => farmer.value?.pondsState ?? 'ready');
const pondsError = computed(() => farmer.value?.pondsError ?? '');

/* ---------- 弹框：销售明细 / 塘口清单 ---------- */
const salesOpen = ref(false);
const pondsOpen = ref(false);

function onPondLocate(pond: FarmerPondRef) {
  emit('pond-locate', pond);
}

const areaText = computed(() =>
  isFarmer.value ? Number(farmer.value?.area) || 0 : Number(farm.value?.area) || 0,
);
const cageText = computed(() => {
  const value = isFarmer.value ? Number(farmer.value?.cage) : Number(farm.value?.cage);
  return (Number.isFinite(value) ? value : 0).toLocaleString();
});
const saleText = computed(() => Number(farm.value?.sale) || 0);

/** 证件照与现场照片：来源已过滤无效 / 截断地址，这里只处理加载失败 */
const certSrc = computed(() => (isFarmer.value ? farmer.value?.certPhoto : undefined));
const photoItems = computed(() => (isFarmer.value ? farmer.value?.photos ?? [] : []));
const failed = ref<Record<string, boolean>>({});
function markFailed(src: string) {
  failed.value = { ...failed.value, [src]: true };
}

/* ---------- 照片预览灯箱 ---------- */
const drawerEl = ref<HTMLElement | null>(null);
const closeBtn = ref<HTMLButtonElement | null>(null);
const previewOpen = ref(false);
const previewList = ref<string[]>([]);
const previewIndex = ref(0);
/** 记录触发预览的元素，关闭后把焦点还回该缩略图（仍在抽屉内） */
let lastFocus: HTMLElement | null = null;

/** 照片墙最多展示 8 张现场照片，其余用末尾「+N」遮罩收口，点击进灯箱看全部 */
const MAX_VISIBLE_PHOTOS = 8;
const visiblePhotos = computed(() => photoItems.value.slice(0, MAX_VISIBLE_PHOTOS));
const hiddenCount = computed(() => Math.max(0, photoItems.value.length - MAX_VISIBLE_PHOTOS));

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
  void nextTick(() => (target?.isConnected ? target : drawerEl.value)?.focus());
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

watch(
  () => [props.farmer?.id, props.farm?.id],
  () => {
    failed.value = {};
    previewOpen.value = false;
    salesOpen.value = false;
    pondsOpen.value = false;
    report.value = null;
    traceAllOpen.value = false;
  },
);

type TraceKey = 'breed' | 'cert' | 'market' | 'pond' | 'water';
const TRACE_TABS: Array<{ k: TraceKey; n: string }> = [
  { k: 'breed', n: '养殖记录' },
  { k: 'cert', n: '承诺达标合格证' },
  { k: 'market', n: '入市检测' },
  { k: 'pond', n: '塘口检测' },
  { k: 'water', n: '水质监测' },
];

/** 溯源记录：原型演示数据（index.html TRACE 常量） */
const TRACE: Record<TraceKey, string[][]> = {
  breed: [
    ['2026-10-26', '养殖记录', '', '鱼苗投喂：白鲢 120 斤'],
    ['2026-10-25', '养殖记录', '', '鱼苗投喂：白鲢 120 斤'],
    ['2026-10-25', '养殖记录', '', '鱼苗投喂：饲料 40 斤'],
    ['2026-10-25', '养殖记录', '', '鱼苗投喂：蚯蚓 20 斤'],
    ['2026-10-23', '养殖记录', '', '网箱巡检：12 口 · 无异常'],
  ],
  cert: [
    ['2026-01-24', '承诺达标合格证', '合格', '查看合格证 · 编号 XT-CN-2601-08'],
    ['2026-01-24', '承诺达标合格证', '合格', '查看合格证 · 编号 XT-CN-2601-07'],
    ['2026-01-23', '承诺达标合格证', '合格', '查看合格证 · 编号 XT-CN-2601-06'],
    ['2025-12-18', '承诺达标合格证', '合格', '查看合格证 · 编号 XT-CN-2512-11'],
  ],
  market: [
    ['2026-01-24', '入市检测', '合格', '恩诺沙星&环丙沙星 检测结果：阴性'],
    ['2026-01-23', '入市检测', '合格', '恩诺沙星&环丙沙星 检测结果：阴性'],
    ['2026-01-22', '入市检测', '合格', '恩诺沙星&环丙沙星 检测结果：阴性'],
    ['2026-01-21', '入市检测', '合格', '恩诺沙星&环丙沙星 检测结果：阴性'],
  ],
  pond: [
    ['2025-11-29', '塘口检测', '合格', '氟苯尼考检测 检测结果：阴性'],
    ['2025-11-29', '塘口检测', '合格', '恩诺沙星&环丙沙星 检测结果：阴性'],
    ['2025-10-15', '塘口检测', '合格', '氟苯尼考检测 检测结果：阴性'],
    ['2025-10-15', '塘口检测', '合格', '恩诺沙星&环丙沙星 检测结果：阴性'],
  ],
  water: [
    ['2025-11-29', '水质监测', '达标', 'pH 7.2 · 溶氧 6.1 mg/L · 氨氮 0.32 mg/L'],
    ['2025-10-15', '水质监测', '达标', 'pH 7.4 · 溶氧 5.8 mg/L · 氨氮 0.35 mg/L'],
  ],
};

const traceTab = ref<TraceKey>('breed');
const rows = computed(() => TRACE[traceTab.value] || []);

/* ---------- 养殖户：销售 / 溯源记录（暂无真实接口，数据来源见 mock/farmerProfile） ---------- */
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
  if (!isFarmer.value || !id) return;
  sales.value = await fetchFarmerSales(id);
}

async function loadFarmerTrace() {
  const id = farmer.value?.id;
  if (!isFarmer.value || !id) {
    farmerRows.value = [];
    return;
  }
  const seq = ++traceSeq;
  const list = await fetchFarmerTrace(id, traceTab.value);
  if (seq === traceSeq) farmerRows.value = list;
}

function selectFarmerTrace(key: TraceKey) {
  if (traceTab.value === key) return;
  traceTab.value = key;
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

watch(
  () => props.farmer?.id,
  () => {
    traceTab.value = 'breed';
    void loadFarmerSales();
    void loadFarmerTrace();
  },
  { immediate: true },
);
</script>

<style scoped>
.drawer-subtabs {
  margin: 2px 0 10px;
}

/* 证件照：竖向证件比例，点击复用照片灯箱查看大图 */
.hero-cert {
  position: relative;
  width: 58px;
  height: 74px;
  flex: none;
  padding: 0;
  overflow: hidden;
  border: 2px solid #ffffff8c;
  border-radius: 4px;
  background: #ffffff24;
  cursor: zoom-in;
}
.hero-cert img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.hero-cert:focus-visible {
  outline: 2px solid var(--teal);
  outline-offset: 1px;
}
/* 悬停提示：底部放大图标 */
.hero-zoom {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  padding-bottom: 3px;
  background: linear-gradient(#04121f00 55%, #04121faa);
  opacity: 0;
  transition: opacity 0.15s;
}
.hero-zoom svg {
  width: 15px;
  height: 15px;
  fill: none;
  stroke: #fff;
  stroke-width: 1.3;
  stroke-linecap: round;
}
.hero-cert:hover .hero-zoom,
.hero-cert:focus-visible .hero-zoom {
  opacity: 1;
}
/* 照片墙：4 列等宽方格，只展示现场照片，统一 1:1 填充 */
.photo-wall {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 6px;
}
.wall-cell {
  position: relative;
  width: 100%;
  aspect-ratio: 1 / 1;
  padding: 0;
  border: 1px solid #8fc7e84d;
  border-radius: 4px;
  background: #eef6fc;
  overflow: hidden;
  cursor: zoom-in;
}
.wall-cell:focus-visible {
  outline: 2px solid var(--teal);
  outline-offset: 1px;
}
.wall-cell img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.wall-cell.is-empty {
  display: grid;
  place-items: center;
  cursor: default;
}
.empty-photos {
  grid-column: span 2;
  grid-row: span 2;
  display: grid;
  place-items: center;
  cursor: default;
}
.wall-note {
  padding: 0 6px;
  font-size: 12px;
  line-height: 16px;
  color: var(--sub);
  text-align: center;
}
.more-mask {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  background: #04121fb3;
  font-family: Bebas;
  font-size: 22px;
  letter-spacing: 1px;
  color: #fff;
}
/* 灯箱：挂到 body，层级高于抽屉与地图弹窗 */
.lightbox {
  position: fixed;
  inset: 0;
  z-index: 3000;
  overflow: hidden;
  background: #04121fd9;
  backdrop-filter: blur(3px);
}
/* 可用区域：四边留白，图片在其中等比缩放，任何比例都不裁切 */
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
.farm-grid b.none {
  font-family: 'Microsoft YaHei', sans-serif;
  font-size: 14px;
  letter-spacing: 0;
  color: var(--sub);
}
/* 塘口数量格：可点击进入塘口清单，外观与其余数值格一致，仅保留手型指针 */
.farm-grid > button.pond-cell {
  display: block;
  width: 100%;
  padding: 6px 10px;
  border: 1px solid #8fc7e866;
  background: #eaf6ffb3;
  font: inherit;
  text-align: left;
  cursor: pointer;
}

/* ---------- 养殖户：销售 / 溯源记录 ---------- */
/* 区块标题：蓝色文字 + 左侧竖线标识 */
.drawer-h3-line {
  display: flex;
  align-items: center;
  gap: 7px;
}
.drawer-h3-line::before {
  content: '';
  flex: none;
  width: 3px;
  height: 15px;
  border-radius: 2px;
  background: var(--brand-2);
}

/* 「销售明细」入口：标题右侧的文字按钮 */
.sales-more {
  margin-left: auto;
  padding: 0;
  border: 0;
  background: none;
  font-size: 12.5px;
  font-weight: 400;
  line-height: 18px;
  color: var(--brand-2);
  cursor: pointer;
}
.sales-more:hover {
  color: var(--teal);
  text-decoration: underline;
}

/* 销售：2×2 四格，白底浅边框，数值蓝色强调 */
.sales-grid > div {
  background: #fff;
  border-color: #8fc7e855;
}

/* 溯源记录：页签与记录卡片 */
.trace-block .trace-tabs button:not(.on) {
  background: #fff;
  border-color: #8fc7e855;
}
.trace-block .trace-row {
  background: #f7fbff;
}
.trace-block .tr-dot {
  margin-left: auto;
}
.trace-block .tr-dot.is-warn {
  background: #e8a33d;
}
.trace-block .tr-dot.is-alert {
  background: #d9534f;
}
.trace-block .tr-ic {
  display: flex;
  align-items: center;
}
.trace-block .tr-ic svg {
  display: block;
  width: 13px;
  height: 13px;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.4;
  stroke-linecap: round;
}
.trace-block .tr-body {
  align-items: center;
  gap: 6px;
  padding: 6px 9px;
}
/* 类型标签：浅蓝底小标签，不再占满整列 */
.trace-block .tr-body b {
  flex: none;
  width: auto;
  padding: 0 6px;
  border-radius: 2px;
  background: #dcebf9;
  font-size: 12px;
  line-height: 18px;
  white-space: nowrap;
}
.trace-block .tr-body span {
  padding: 0;
  font-size: 13px;
  line-height: 18px;
}

/* 可查看报告的记录：整卡可点，右侧给一个轻提示 */
.trace-row.is-link {
  width: 100%;
  font: inherit;
  text-align: left;
  color: inherit;
  cursor: pointer;
}
.trace-row.is-link:focus-visible {
  outline: 2px solid var(--teal);
  outline-offset: -2px;
}
.trace-row.is-link:hover .tr-link {
  text-decoration: underline;
}
.tr-link {
  flex: none;
  margin-left: auto;
  padding-left: 8px;
  font-style: normal;
  font-size: 12px;
  line-height: 18px;
  color: var(--accent);
  white-space: nowrap;
}

/* 抽屉内只剩最近 5 条，更多记录进弹框 */
.trace-more {
  width: 100%;
  margin-top: 4px;
  padding: 6px 0;
  border: 0;
  background: transparent;
  font-size: 12.5px;
  line-height: 18px;
  color: var(--accent);
  cursor: pointer;
}
.trace-more:hover {
  color: var(--teal);
  text-decoration: underline;
}
</style>

<!-- 深色主题覆盖：非 scoped，确保 body.dark 祖先选择器生效 -->
<style>
body.dark #drawer .drawer-h3-line::before {
  background: var(--teal);
}
body.dark #drawer .sales-more {
  color: var(--teal);
}

/* 销售四格：深底 + 低对比描边 */
body.dark #drawer .sales-grid > div {
  background: var(--edge);
  border-color: var(--line);
}

/* 塘口数量入口格 */
body.dark #drawer .farm-grid > button.pond-cell {
  background: var(--edge);
  border-color: var(--line);
}

/* 照片墙占位 */
body.dark #drawer .wall-cell {
  background: var(--edge);
  border-color: var(--line);
}
body.dark #drawer .wall-note {
  color: var(--sub);
}

/* 溯源记录：未选中页签改为透明 + 浅色描边 */
body.dark #drawer .trace-block .trace-tabs button:not(.on) {
  background: transparent;
  border-color: var(--line);
  color: var(--sub);
}
/* 记录卡片：深底、浅色描边 */
body.dark #drawer .trace-block .trace-row {
  background: var(--edge);
  border-color: var(--line);
}
/* 类型标签与正文提升对比度 */
body.dark #drawer .trace-block .tr-body b {
  background: color-mix(in srgb, var(--line) 26%, transparent);
  color: var(--ink);
}
body.dark #drawer .trace-block .tr-body span {
  color: var(--ink);
}
</style>
