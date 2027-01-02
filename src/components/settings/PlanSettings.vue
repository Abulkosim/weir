<script setup lang="ts">
import { ref, watch } from 'vue'
import { parsePlan } from '../../lib/plan'

const props = defineProps<{ download: number | null; upload: number | null }>()
const emit = defineEmits<{ save: [change: { planDownloadMbps?: number | null; planUploadMbps?: number | null }] }>()
const fields = [
  { key: 'planDownloadMbps', label: 'Download' },
  { key: 'planUploadMbps', label: 'Upload' },
] as const
const text = ref({ planDownloadMbps: '', planUploadMbps: '' })
const invalid = ref({ planDownloadMbps: false, planUploadMbps: false })

watch(() => [props.download, props.upload] as const, ([download, upload]) => {
  text.value = { planDownloadMbps: download === null ? '' : String(download), planUploadMbps: upload === null ? '' : String(upload) }
  invalid.value = { planDownloadMbps: false, planUploadMbps: false }
}, { immediate: true })

function commit(key: (typeof fields)[number]['key']): void {
  const value = parsePlan(text.value[key])
  invalid.value[key] = value === 'invalid'
  if (value === 'invalid') return
  const current = key === 'planDownloadMbps' ? props.download : props.upload
  if (value !== current) emit('save', { [key]: value })
}
</script>

<template>
  <section class="section">
    <div class="section-head"><h2 class="section-label">Your plan</h2></div>
    <div class="group">
      <div v-for="field in fields" :key="field.key" class="row settings-row">
        <div class="row-copy"><label :for="field.key" class="row-title">{{ field.label }}<span class="sr-only"> speed in Mbps</span></label></div>
        <span class="speed-field">
          <input :id="field.key" v-model="text[field.key]" class="text-input" inputmode="numeric" autocomplete="off" placeholder="Not set" :aria-invalid="invalid[field.key] || undefined" :aria-describedby="invalid[field.key] ? 'plan-error' : undefined" @change="commit(field.key)" @keydown.enter="commit(field.key)">
          <span class="speed-field-unit" aria-hidden="true">Mbps</span>
        </span>
      </div>
    </div>
    <p v-if="invalid.planDownloadMbps || invalid.planUploadMbps" id="plan-error" class="field-error settings-caption" role="alert">Enter a whole number of Mbps, or leave it empty.</p>
    <p v-else class="settings-caption">The speeds your provider sells. Results show how close you get.</p>
  </section>
</template>
