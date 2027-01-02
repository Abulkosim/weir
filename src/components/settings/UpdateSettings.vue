<script setup lang="ts">
import { computed } from 'vue'
import { version } from '../../../package.json'
import { updateAvailable, type UpdateState } from '../../lib/updater'
import AppSwitch from '../ui/AppSwitch.vue'

const props = defineProps<{ state: UpdateState; busy: boolean; demo: boolean; autoCheck: boolean }>()
const emit = defineEmits<{ check: []; install: []; autoCheck: [value: boolean] }>()
const available = computed(() => updateAvailable(props.state))
const progress = computed(() => props.state.kind === 'downloading' && props.state.total
  ? Math.min(100, Math.round(props.state.downloaded / props.state.total * 100)) : undefined)
const copy = computed(() => {
  const state = props.state
  if (props.demo && state.kind === 'idle') return 'Update checks require the desktop app.'
  switch (state.kind) {
    case 'idle': return props.autoCheck ? 'Checks once a day.' : 'Checks only when you ask.'
    case 'checking': return 'Checking for updates…'
    case 'current': return 'Up to date.'
    case 'available': return `Version ${state.version} available.`
    case 'downloading': return `Downloading ${state.version}…`
    case 'installing': return 'Installing. Weir will restart.'
    case 'error': return state.message
    default: { const exhaustive: never = state; return exhaustive }
  }
})
const dot = computed(() => {
  if (props.demo && props.state.kind === 'idle') return null
  switch (props.state.kind) {
    case 'checking': case 'downloading': case 'installing': return 'dot-accent dot-pulse'
    case 'current': case 'available': return 'dot-accent'
    default: return null
  }
})
const action = computed(() => {
  if (props.state.kind === 'available') return 'Install and restart'
  if (props.state.kind === 'downloading') return progress.value === undefined ? 'Downloading…' : `${progress.value}% downloaded`
  if (props.state.kind === 'installing') return 'Installing…'
  if (props.busy) return 'Checking…'
  return 'Check for updates'
})
function activate(): void {
  if (props.busy || props.demo) return
  if (props.state.kind === 'available') emit('install')
  else emit('check')
}
</script>

<template>
  <section class="section update-settings" aria-labelledby="updates-title">
    <div class="section-head"><h2 id="updates-title" class="section-label updates-title">Updates<span v-if="available" class="dot dot-accent" aria-hidden="true"/></h2></div>
    <div class="group">
      <div class="row settings-row">
        <div class="row-copy"><p id="update-auto-label" class="row-title">Check for updates daily</p><p class="row-hint">Updates install only when you choose.</p></div>
        <AppSwitch aria-labelledby="update-auto-label" :model-value="autoCheck" @update:model-value="emit('autoCheck', $event)"/>
      </div>
      <div class="row settings-row update-row" :class="{ 'is-error': state.kind === 'error' }">
        <div class="row-copy">
          <p class="row-title">Version {{ version }}</p>
          <p class="row-hint status update-message" :class="{ 'is-danger': state.kind === 'error' }" :role="state.kind === 'error' ? 'alert' : 'status'"><span v-if="dot" class="dot" :class="dot"/><span>{{ copy }}</span></p>
        </div>
        <button class="button update-action" :class="{ 'button-primary': state.kind === 'available' }" :aria-disabled="busy || demo" :aria-busy="busy" @click="activate">{{ action }}</button>
        <div v-if="state.kind === 'downloading'" class="meter update-progress" :class="{ 'is-indeterminate': progress === undefined }" role="progressbar" aria-label="Update download" :aria-valuenow="progress" :aria-valuemin="0" :aria-valuemax="100"><span :style="{ width: `${progress ?? 100}%` }"/></div>
      </div>
    </div>
  </section>
</template>
