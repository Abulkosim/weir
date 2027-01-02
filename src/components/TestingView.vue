<script setup lang="ts">
import { computed } from 'vue'
import AppIcon from './AppIcon.vue'
import LiveChart from './LiveChart.vue'
import PopoverView from './PopoverView.vue'
import { formatMb, formatMbps, formatMs, server } from '../lib/format'
import type { Progress } from '../lib/model'
import { useTween } from '../lib/tween'

const props = defineProps<{ progress: Progress; samples: number[] }>()
defineEmits<{ cancel: [] }>()

const steps = [
  { phase: 'latency', label: 'Latency', spanMs: 1_500 },
  { phase: 'download', label: 'Download', spanMs: 10_000 },
  { phase: 'upload', label: 'Upload', spanMs: 8_000 },
] as const
const order = { connecting: 0, latency: 0, download: 1, upload: 2 } as const
const current = computed(() => order[props.progress.phase])
const span = computed(() => steps[current.value].spanMs)
const fill = (index: number) => index < current.value ? 1 : index > current.value ? 0 : Math.min(0.95, props.progress.phaseMs / span.value)
const transferring = computed(() => props.progress.phase === 'download' || props.progress.phase === 'upload')
const live = useTween(() => transferring.value ? props.progress.liveMbps : null)
const heroLabel = computed(() => props.progress.phase === 'upload' ? 'Upload' : props.progress.phase === 'download' ? 'Download' : 'Latency')
const status = computed(() => ({ connecting: 'Connecting to Cloudflare', latency: 'Measuring latency', download: 'Measuring download', upload: 'Measuring upload' })[props.progress.phase])
</script>

<template>
  <PopoverView>
    <template #header>
      <span class="status where"><span class="dot dot-accent dot-pulse"/><span class="where-text">{{ progress.colo ? server('Cloudflare', progress.colo) : 'Cloudflare' }}</span></span>
      <span class="sr-only" role="status">{{ status }}</span>
    </template>

    <section class="speed is-live" aria-label="Test in progress">
      <ol class="steps">
        <li v-for="(step, index) in steps" :key="step.phase" class="step" :class="{ 'is-on': index === current, 'is-done': index < current }">
          <span class="meter" aria-hidden="true"><span :style="{ width: `${fill(index) * 100}%` }"/></span>{{ step.label }}
        </li>
      </ol>
      <p class="speed-label">{{ heroLabel }}</p>
      <p v-if="transferring" class="speed-value" aria-hidden="true"><span class="speed-number">{{ live === null ? '–' : formatMbps(live) }}</span><span class="speed-unit">Mbps</span></p>
      <p v-else class="speed-value" aria-hidden="true"><span class="speed-number">{{ progress.latencyMs === null ? '–' : formatMs(progress.latencyMs) }}</span><span class="speed-unit">ms</span></p>
      <div class="chart">
        <LiveChart v-if="transferring" :samples="samples" :span-ms="span"/>
      </div>
    </section>

    <div class="group metrics">
      <div class="row metric">
        <template v-if="progress.phase === 'upload'">
          <span class="row-icon" aria-hidden="true"><AppIcon name="download" :size="15"/></span>
          <div class="row-copy"><p class="row-title">Download</p><p class="row-hint">Done</p></div>
          <p class="metric-value">{{ formatMbps(progress.downloadMbps ?? 0) }}<small>Mbps</small></p>
        </template>
        <template v-else>
          <span class="row-icon" aria-hidden="true"><AppIcon name="upload" :size="15"/></span>
          <div class="row-copy"><p class="row-title">Upload</p><p class="row-hint">Next</p></div>
          <p class="metric-value is-empty">–</p>
        </template>
      </div>
      <div class="row metric">
        <template v-if="transferring">
          <span class="row-icon" aria-hidden="true"><AppIcon name="pulse" :size="15"/></span>
          <div class="row-copy"><p class="row-title">Latency</p><p class="row-hint">{{ progress.loadedMs === null ? 'Under load next' : `${formatMs(progress.loadedMs)} ms under load` }}</p></div>
          <p v-if="progress.latencyMs !== null" class="metric-value">{{ formatMs(progress.latencyMs) }}<small>ms</small></p>
          <p v-else class="metric-value is-empty">–</p>
        </template>
        <template v-else>
          <span class="row-icon" aria-hidden="true"><AppIcon name="download" :size="15"/></span>
          <div class="row-copy"><p class="row-title">Download</p><p class="row-hint">Next</p></div>
          <p class="metric-value is-empty">–</p>
        </template>
      </div>
    </div>

    <template #footer>
      <span class="status note"><span class="note-text">Used {{ formatMb(progress.bytesUsed) }} so far</span></span>
      <button class="button" data-autofocus @click="$emit('cancel')">Cancel</button>
    </template>
  </PopoverView>
</template>
