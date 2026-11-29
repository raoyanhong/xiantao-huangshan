<template>
  <Teleport to="#stage" defer>
    <div v-if="data" id="chain-panel-left" class="cp-topic-side">
      <PanelShell class="cp-topic-panel" title="政策赋能" body-class="cp-body cp-servbody">
        <template #header-extra>
          <button class="cp-topic-more" type="button" @click="notify('政策赋能')">更多&gt;</button>
        </template>
        <div class="cp-topic-body">
          <KpiGrid class="cp-topic-kpis" :items="data.policyKpis" :icons="SERVICE_POLICY_ICONS" />
        </div>
      </PanelShell>

      <PanelShell class="cp-topic-panel" title="协作赋能" body-class="cp-body cp-servbody">
        <template #header-extra>
          <button class="cp-topic-more" type="button" @click="notify('协作赋能')">更多&gt;</button>
        </template>
        <div class="cp-topic-body">
          <div class="cp-topic-photo">
            <PhotoPair fill :photos="[data.association.photo]" :resolve="resolveServiceImage" />
          </div>
          <TagRows :rows="associationRows" />
        </div>
      </PanelShell>

      <PanelShell class="cp-topic-panel cp-topic-grow" title="技术赋能" body-class="cp-body cp-servbody">
        <template #header-extra>
          <span class="cp-topic-pill is-active">400 × 378</span>
          <button class="cp-topic-more" type="button" @click="notify('技术赋能')">更多&gt;</button>
        </template>
        <div class="cp-topic-body">
          <TechGrid :items="data.tech" />
        </div>
      </PanelShell>
    </div>
    <div v-else-if="error" class="cp-note">{{ error }}</div>
  </Teleport>

  <div v-if="data" class="cp-topic-side">
    <PanelShell class="cp-topic-panel" title="金融保险" body-class="cp-body cp-servbody">
      <div class="cp-topic-body">
        <div class="cp-topic-subhead">
          <span>金融赋能</span>
          <button class="cp-topic-more" type="button" @click="notify('金融赋能')">更多&gt;</button>
        </div>
        <BankTable :banks="data.banks" />
        <div class="cp-topic-subhead"><span>金融赋能</span></div>
        <InsuranceCards :items="data.insurance" />
      </div>
    </PanelShell>

    <PanelShell v-if="seed?.experts?.length" class="cp-topic-panel cp-topic-grow" title="专家团队" body-class="cp-body cp-servbody">
      <template #header-extra>
        <span class="cp-topic-pill is-plain">专家 {{ seed.experts.length }} 位</span>
      </template>
      <div class="cp-topic-body">
        <ExpertList :experts="seed.experts" @consult="onConsult" />
      </div>
    </PanelShell>
  </div>
  <div v-else-if="error" class="cp-note">{{ error }}</div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import KpiGrid from '@/components/data-widgets/KpiGrid.vue'
import PanelShell from '@/components/panel/PanelShell.vue'
import PhotoPair from '@/components/data-widgets/PhotoPair.vue'
import TagRows from '@/components/data-widgets/TagRows.vue'
import ExpertList from '@/modules/seed-chain/components/ExpertList.vue'
import { useSeedChain } from '@/modules/seed-chain/useSeedChain'
import '@/styles/topic-panel.css'
import { resolveServiceImage, SERVICE_POLICY_ICONS } from './assets'
import { useServiceChain } from './useServiceChain'
import BankTable from './components/BankTable.vue'
import InsuranceCards from './components/InsuranceCards.vue'
import TechGrid from './components/TechGrid.vue'

const { data, error } = useServiceChain()
const { data: seed } = useSeedChain()

const emit = defineEmits<{ notify: [message: string] }>()

function notify(module: string) {
  emit('notify', `${module} · 明细入口，演示环境待接入`)
}

function onConsult(name: string) {
  emit('notify', `${name} · 专家咨询入口，演示环境待接入`)
}

function associationTone(note: string) {
  if (note.includes('持续')) return undefined
  if (note.includes('联动')) return 'blue' as const
  if (note.includes('全市')) return 'green' as const
  return 'purple' as const
}

const associationRows = computed(() =>
  (data.value?.association.details ?? []).map(item => ({
    label: item.label,
    value: item.value,
    tag: item.note,
    tone: associationTone(item.note),
  })),
)
</script>
