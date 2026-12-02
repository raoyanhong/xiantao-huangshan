<template>
  <Teleport v-if="mounted" to="#stage">
    <div id="chain-panel-left" class="cp-topic-side">
      <PanelShell class="cp-topic-panel cp-ratio" style="--panel-ratio: 276" title="政策赋能" body-class="cp-body cp-servbody">
        <template #header-extra>
          <button class="cp-topic-more" type="button" @click="notify('政策赋能')">更多&gt;</button>
        </template>
        <div class="cp-topic-body">
          <div class="cp-policy-grid">
            <div v-for="(item, idx) in viewData.policyKpis" :key="item.label" class="cp-policy-card">
              <img :src="SERVICE_POLICY_ICONS[idx]" alt="" />
              <div class="cp-policy-meta">
                <span class="cp-policy-label">{{ item.label }}</span>
                <b class="cp-policy-val" :class="{ 'is-text': item.isTextValue }">
                  <i v-if="item.prefix" class="cp-policy-prefix">{{ item.prefix }}</i>
                  {{ item.value }}
                  <small v-if="item.unit">{{ item.unit }}</small>
                </b>
              </div>
            </div>
          </div>
        </div>
      </PanelShell>

      <PanelShell class="cp-topic-panel cp-ratio" style="--panel-ratio: 378" title="协作赋能" body-class="cp-body cp-servbody">
        <template #header-extra>
          <button class="cp-topic-more" type="button" @click="notify('协作赋能')">更多&gt;</button>
        </template>
        <div class="cp-topic-body">
          <div class="cp-topic-photo cp-collab-photo">
            <PhotoPair fill :photos="[viewData.association.photo]" :resolve="resolveServiceImage" />
          </div>
          <TagRows :rows="viewData.association.rows" label-width="76px" />
        </div>
      </PanelShell>

      <PanelShell class="cp-topic-panel cp-ratio" style="--panel-ratio: 276" title="技术赋能" body-class="cp-body cp-servbody">
        <template #header-extra>
          <button class="cp-topic-more" type="button" @click="notify('技术赋能')">更多&gt;</button>
        </template>
        <div class="cp-topic-body">
          <TechGrid :items="viewData.tech" />
        </div>
      </PanelShell>
    </div>
  </Teleport>

  <div class="cp-topic-side">
    <PanelShell class="cp-topic-panel cp-ratio" style="--panel-ratio: 468" title="金融保险" body-class="cp-body cp-servbody">
      <div class="cp-topic-body">
        <BlockTitle class="topic-block-title" title="金融赋能">
          <template #action>
            <button class="cp-topic-more" type="button" @click="notify('金融赋能')">更多&gt;</button>
          </template>
        </BlockTitle>
        <BankTable :banks="viewData.banks" />
        <BlockTitle class="topic-block-title" title="保险赋能" />
        <InsuranceCards :items="viewData.insurance" />
      </div>
    </PanelShell>

    <PanelShell class="cp-topic-panel cp-ratio" style="--panel-ratio: 468" title="专家团队" body-class="cp-body cp-servbody">
      <template #header-extra>
        <span class="cp-topic-pill is-plain">专家 {{ expertsList.length }} 位</span>
      </template>
      <div class="cp-topic-body">
        <ExpertList :experts="expertsList" @consult="onConsult" />
      </div>
    </PanelShell>

    <ExpertCallDialog v-if="mounted" :open="callOpen" :expert="callingExpert" @close="callOpen = false" />
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import PanelShell from '@/components/panel/PanelShell.vue'
import BlockTitle from '@/components/panel/BlockTitle.vue'
import PhotoPair from '@/components/data-widgets/PhotoPair.vue'
import TagRows from '@/components/data-widgets/TagRows.vue'
import ExpertList from '@/modules/seed-chain/components/ExpertList.vue'
import type { Expert } from '@/modules/seed-chain/types'
import { useSeedChain } from '@/modules/seed-chain/useSeedChain'
import '@/styles/topic-panel.css'
import { resolveServiceImage, SERVICE_POLICY_ICONS } from './assets'
import { SERVICE_FIGMA_DATA } from './figmaData'
import { useServiceChain } from './useServiceChain'
import BankTable from './components/BankTable.vue'
import InsuranceCards from './components/InsuranceCards.vue'
import TechGrid from './components/TechGrid.vue'
import ExpertCallDialog from './components/ExpertCallDialog.vue'

const mounted = ref(false)
onMounted(() => {
  mounted.value = true
})

/** 保留真实接口加载口子：后续接入后端数据时可从 _apiData / _seed 覆盖 SERVICE_FIGMA_DATA */
const { data: _apiData } = useServiceChain()
const { data: _seed } = useSeedChain()
const viewData = computed(() => SERVICE_FIGMA_DATA)
const expertsList = computed(() => viewData.value.experts)

const callOpen = ref(false)
const callingExpert = ref<Expert | null>(null)

const emit = defineEmits<{ notify: [message: string] }>()

function notify(module: string) {
  emit('notify', `${module} · 明细入口，演示环境待接入`)
}

function onConsult(name: string) {
  const matched = expertsList.value.find(e => e.name === name) ?? null
  callingExpert.value = matched ?? {
    name,
    category: '院所专家',
    title: '仙桃黄鳝产业特聘专家',
    description: '',
  }
  callOpen.value = true
}
</script>

<style scoped>
.cp-collab-photo {
  flex: 0 0 122px;
  height: 122px;
}
.cp-policy-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  grid-auto-rows: 1fr;
  gap: 8px;
  flex: 1 1 0;
  min-height: 0;
}
.cp-policy-card {
  position: relative;
  display: flex;
  align-items: center;
  gap: 10px;
  height: 100%;
  min-height: 76px;
  padding: 0 10px;
  border: 1px solid rgba(255, 255, 255, 0.95);
  border-radius: 4px;
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.95) 0%, rgba(220, 238, 255, 0.85) 100%);
  box-shadow: 0 3px 8px rgba(22, 67, 135, 0.06);
  overflow: hidden;
}
.cp-policy-card::after {
  content: '';
  position: absolute;
  left: 8%;
  right: 8%;
  bottom: 0;
  height: 2px;
  background: linear-gradient(90deg, rgba(82, 186, 255, 0) 0%, rgba(82, 186, 255, 0.65) 28%, #c5fcff 50%, rgba(82, 186, 255, 0.65) 72%, rgba(82, 186, 255, 0) 100%);
  pointer-events: none;
}
.cp-policy-card img {
  width: 40px;
  height: 40px;
  flex: none;
}
.cp-policy-meta {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}
.cp-policy-label {
  font-size: 18px;
  font-weight: 700;
  line-height: 24px;
  color: #164387;
  white-space: nowrap;
}
.cp-policy-val {
  font-family: Bebas, "Microsoft YaHei", sans-serif;
  font-size: 27px;
  line-height: 28px;
  font-weight: 400;
  color: #2371f7;
  white-space: nowrap;
}
.cp-policy-val.is-text {
  font-family: "Microsoft YaHei", "PingFang SC", sans-serif;
  font-size: 18px;
  font-weight: 700;
}
.cp-policy-prefix {
  font-style: normal;
  font-family: "Microsoft YaHei", "PingFang SC", sans-serif;
  font-size: 18px;
  font-weight: 700;
  color: #ff4f52;
  margin-right: 2px;
}
.cp-policy-val small {
  margin-left: 3px;
  font: 700 18px/24px "Microsoft YaHei", "PingFang SC", sans-serif;
  color: #164387;
}
body.dark .cp-policy-card {
  background: linear-gradient(180deg, #0e3562, #0a2a52);
  border-color: #1b5a93;
}
body.dark .cp-policy-label,
body.dark .cp-policy-val small {
  color: #d8ecff;
}
</style>
