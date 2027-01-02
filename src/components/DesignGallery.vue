<script setup lang="ts">
import { ref } from 'vue'
import AppIcon from './AppIcon.vue'
import AppSelect from './ui/AppSelect.vue'
import AppSwitch from './ui/AppSwitch.vue'

const enabled = ref(true)
const theme = ref('system')
const themes = [{ value: 'system', label: 'System' }, { value: 'light', label: 'Light' }, { value: 'dark', label: 'Dark' }]
</script>

<template>
  <div class="popover-body gallery">
    <section class="section">
      <div class="section-head"><h2 class="section-label">Numbers</h2></div>
      <div class="speed">
        <p class="speed-label">Download</p>
        <p class="speed-value"><span class="speed-number">312</span><span class="speed-unit">Mbps</span></p>
        <div class="plan-share"><div class="meter"><span style="width: 62%"/></div><p class="speed-hint">62% of your 500 Mbps plan</p></div>
      </div>
      <div class="group">
        <div class="row metric"><span class="row-icon"><AppIcon name="upload" :size="15"/></span><div class="row-copy"><p class="row-title">Upload</p><p class="row-hint">82% of 50 Mbps plan</p></div><p class="metric-value">41<small>Mbps</small></p></div>
        <div class="row metric"><span class="row-icon"><AppIcon name="pulse" :size="15"/></span><div class="row-copy"><p class="row-title">Latency</p><p class="row-hint">62 ms under load</p></div><p class="metric-value">14<small>ms</small></p></div>
      </div>
    </section>
    <section class="section">
      <div class="section-head"><h2 class="section-label">States</h2></div>
      <div class="group">
        <div class="row"><span class="dot dot-accent"/><span class="row-copy">Good for 4K video and calls</span></div>
        <div class="row"><span class="dot dot-warning"/><span class="row-copy">Calls may stutter: latency jumps to 180 ms under load</span></div>
        <div class="row"><span class="dot dot-danger"/><span class="row-copy">No internet since 14:02</span></div>
      </div>
      <p class="banner"><AppIcon name="alert" :size="14"/><span>You’re on a hotspot. A test uses up to 1 GB.</span></p>
      <p class="banner banner-danger"><AppIcon name="offline" :size="14"/><span>No internet since 14:02</span></p>
    </section>
    <section class="section">
      <div class="section-head"><h2 class="section-label">Controls</h2></div>
      <div class="gallery-row">
        <button class="button button-primary">Test</button>
        <button class="button">Cancel</button>
        <button class="button button-small">Export CSV</button>
        <button class="icon-button" aria-label="History"><AppIcon name="history" :size="16"/></button>
        <button class="icon-button" aria-label="Settings"><AppIcon name="settings" :size="16"/></button>
        <button class="text-button"><AppIcon name="copy" :size="13"/>Copy summary</button>
      </div>
      <div class="group">
        <div class="row"><div class="row-copy"><label class="row-title" for="gallery-switch">Launch at login</label></div><AppSwitch id="gallery-switch" v-model="enabled"/></div>
        <div class="row"><div class="row-copy"><p id="gallery-theme" class="row-title">Theme</p></div><AppSelect v-model="theme" :options="themes" aria-labelledby="gallery-theme"/></div>
      </div>
    </section>
  </div>
</template>
