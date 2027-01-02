<script setup lang="ts">
import { computed } from 'vue'
import AppIcon from './AppIcon.vue'
import AppTooltip from './ui/AppTooltip.vue'
import PopoverView from './PopoverView.vue'
import { relativeAge } from '../lib/format'
import type { Diagnosis } from '../lib/model'

const props = defineProps<{ diagnosis: Diagnosis | null; checking: boolean; now: number }>()
defineEmits<{ back: []; check: [] }>()

const icons = { wifi: 'wifi', router: 'router', dns: 'dns', internet: 'globe' } as const
const placeholder: { key: keyof typeof icons; label: string }[] = [
  { key: 'wifi', label: 'Wi-Fi' },
  { key: 'router', label: 'Router' },
  { key: 'dns', label: 'DNS' },
  { key: 'internet', label: 'Internet' },
]
const tone = computed(() => props.diagnosis?.status === 'bad' ? 'dot-danger' : props.diagnosis?.status === 'fair' ? 'dot-warning' : 'dot-accent')
const stepTone = { good: 'dot-accent', fair: 'dot-warning', bad: 'dot-danger', skipped: 'dot-hollow' } as const
const statusWord = { good: 'Good', fair: 'Slow', bad: 'Problem', skipped: 'Not checked' } as const
</script>

<template>
  <PopoverView>
    <template #header>
      <AppTooltip text="Back" :keys="['Esc']"><button class="icon-button" aria-label="Back" @click="$emit('back')"><AppIcon name="back" :size="16"/></button></AppTooltip>
      <h1 class="popover-title">Connection</h1>
      <span class="spacer"/>
      <span v-if="diagnosis && !checking" class="header-note">Checked {{ relativeAge(diagnosis.checkedAtMs, now) }}</span>
    </template>

    <template v-if="checking">
      <p class="check-headline" role="status"><span class="dot dot-accent dot-pulse"/><span>Checking your connection</span></p>
      <ul class="group check-steps" aria-busy="true">
        <li v-for="item in placeholder" :key="item.key" class="row check-step is-pending">
          <span class="row-icon" aria-hidden="true"><AppIcon :name="icons[item.key]" :size="15"/></span>
          <p class="row-copy row-title">{{ item.label }}</p>
          <span class="skeleton check-skeleton"/>
        </li>
      </ul>
    </template>

    <template v-else-if="diagnosis">
      <p class="check-headline" role="status"><span class="dot" :class="tone"/><span>{{ diagnosis.headline }}</span></p>
      <ul class="group check-steps">
        <li v-for="item in diagnosis.steps" :key="item.key" class="row check-step" :class="`is-${item.status}`">
          <span class="row-icon" aria-hidden="true"><AppIcon :name="icons[item.key]" :size="15"/></span>
          <p class="row-copy row-title">{{ item.label }}</p>
          <span class="check-text">{{ item.text }}</span>
          <span class="dot" :class="stepTone[item.status]" role="img" :aria-label="statusWord[item.status]"/>
        </li>
      </ul>
    </template>

    <section v-else class="empty never">
      <span class="empty-glyph" aria-hidden="true"><AppIcon name="pulse" :size="20"/></span>
      <h2>Is it you or the internet?</h2>
      <p>Checks your Wi-Fi, your router, your DNS server and Cloudflare, one after another. Takes a few seconds.</p>
    </section>

    <template #footer>
      <span class="status note"><span class="note-text">Uses about 10 kB. No speed test.</span></span>
      <button class="button button-primary" :disabled="checking" @click="$emit('check')">{{ diagnosis ? 'Check again' : 'Check' }}</button>
    </template>
  </PopoverView>
</template>
