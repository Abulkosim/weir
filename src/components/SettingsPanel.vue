<script setup lang="ts">
import { ref } from 'vue'
import { AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogOverlay, AlertDialogPortal, AlertDialogRoot, AlertDialogTitle } from 'reka-ui'
import type { Settings, View } from '../lib/model'
import AppIcon from './AppIcon.vue'
import AppSwitch from './ui/AppSwitch.vue'
import AppTooltip from './ui/AppTooltip.vue'
import PopoverView from './PopoverView.vue'
import UpdateSettings from './settings/UpdateSettings.vue'
import ScheduleSettings from './settings/ScheduleSettings.vue'
import PlanSettings from './settings/PlanSettings.vue'
import ShortcutField from './settings/ShortcutField.vue'
import type { UpdateState } from '../lib/updater'
import { isWindows } from '../lib/platform'

const props = defineProps<{ settings: Settings; estimate: View['estimate']; lastTestMs: number | null; now: number; metered: boolean; historyCount: number; updateState: UpdateState; updateBusy: boolean; demo: boolean }>()
const emit = defineEmits<{ back: []; save: [settings: Settings]; export: []; report: []; clear: []; checkUpdate: []; installUpdate: [] }>()
const confirmClear = ref(false)
const isMac = !isWindows
const themes: { id: Settings['theme']; label: string; icon: 'system' | 'sun' | 'moon' }[] = [
  { id: 'system', label: 'System', icon: 'system' },
  { id: 'light', label: 'Light', icon: 'sun' },
  { id: 'dark', label: 'Dark', icon: 'moon' },
]

function patch(change: Partial<Settings>): void {
  emit('save', { ...props.settings, ...change })
}
</script>

<template>
  <PopoverView>
    <template #header>
      <AppTooltip text="Back" :keys="['Esc']"><button class="icon-button" aria-label="Back" @click="$emit('back')"><AppIcon name="back" :size="16"/></button></AppTooltip>
      <h1 class="popover-title">Settings</h1>
      <span class="spacer"/>
      <span class="header-note">Saves automatically</span>
    </template>

    <div class="settings-content">
      <section class="section">
        <div class="section-head"><h2 class="section-label">Appearance</h2></div>
        <div class="group">
          <div class="row settings-row theme-row">
            <div class="row-copy"><p id="theme-label" class="row-title">Theme</p></div>
            <div class="segmented theme-options" role="group" aria-labelledby="theme-label">
              <button v-for="theme in themes" :key="theme.id" type="button" :aria-pressed="settings.theme === theme.id" @click="patch({ theme: theme.id })"><AppIcon :name="theme.icon" :size="13"/>{{ theme.label }}</button>
            </div>
          </div>
        </div>
      </section>

      <section class="section">
        <div class="section-head"><h2 class="section-label">Tray &amp; startup</h2></div>
        <div class="group">
          <div v-if="isMac" class="row settings-row">
            <div class="row-copy"><p id="tray-speed-label" class="row-title">Show speed next to icon</p><p class="row-hint">The last download speed, in Mbps.</p></div>
            <AppSwitch :model-value="settings.traySpeed" aria-labelledby="tray-speed-label" @update:model-value="patch({ traySpeed: $event })"/>
          </div>
          <ShortcutField :model-value="settings.shortcut" @update:model-value="patch({ shortcut: $event })"/>
          <div class="row settings-row">
            <div class="row-copy"><p id="autostart-label" class="row-title">Launch at login</p></div>
            <AppSwitch :model-value="settings.autostart" aria-labelledby="autostart-label" @update:model-value="patch({ autostart: $event })"/>
          </div>
        </div>
      </section>

      <PlanSettings :download="settings.planDownloadMbps" :upload="settings.planUploadMbps" @save="patch"/>

      <ScheduleSettings :schedule="settings.scheduledTests" :estimate="estimate" :last-test-ms="lastTestMs" :now="now" :metered="metered" @save="patch({ scheduledTests: $event })"/>

      <section class="section">
        <div class="section-head"><h2 class="section-label">Outages</h2></div>
        <div class="group">
          <div class="row settings-row">
            <div class="row-copy"><p id="watch-label" class="row-title">Watch for outages</p><p class="row-hint">A tiny check about once a minute, under 2 kB. Outages go into History with where they broke.</p></div>
            <AppSwitch :model-value="settings.watchOutages" aria-labelledby="watch-label" @update:model-value="patch({ watchOutages: $event })"/>
          </div>
          <div class="row settings-row" :class="{ 'is-disabled': !settings.watchOutages }">
            <div class="row-copy"><p id="notify-label" class="row-title">Notify when it drops and returns</p></div>
            <AppSwitch :model-value="settings.notifyOutages" aria-labelledby="notify-label" :disabled="!settings.watchOutages" @update:model-value="patch({ notifyOutages: $event })"/>
          </div>
        </div>
      </section>

      <section class="section">
        <div class="section-head"><h2 class="section-label">History</h2></div>
        <div class="group">
          <div class="row settings-row">
            <div class="row-copy"><p class="row-title">{{ historyCount === 1 ? '1 test' : `${historyCount} tests` }}</p><p class="row-hint">Kept on this computer for a year.</p></div>
            <button class="button" :disabled="!historyCount" @click="$emit('export')">Export CSV</button>
          </div>
          <div class="row settings-row">
            <div class="row-copy"><p class="row-title">Report for your provider</p><p class="row-hint">A PDF of the last 30 days: speeds against your plan, slow hours and outages.</p></div>
            <button class="button" :disabled="!historyCount" @click="$emit('report')">Save PDF</button>
          </div>
          <div class="row settings-row">
            <div class="row-copy"><p class="row-title">Clear history</p></div>
            <button class="button button-danger" :disabled="!historyCount" @click="confirmClear = true">Clear…</button>
          </div>
        </div>
      </section>

      <UpdateSettings :state="updateState" :busy="updateBusy" :demo="demo" :auto-check="settings.autoCheckUpdates" @check="$emit('checkUpdate')" @install="$emit('installUpdate')" @auto-check="patch({ autoCheckUpdates: $event })"/>

      <p class="settings-caption">Tests run against Cloudflare’s speed test servers. Weir has no accounts, ads or tracking, and history never leaves this computer. github.com/Abulkosim/weir</p>
    </div>

    <AlertDialogRoot v-model:open="confirmClear">
      <AlertDialogPortal to=".popover">
        <AlertDialogOverlay class="modal-backdrop">
          <AlertDialogContent class="confirm-dialog">
            <AlertDialogTitle as="h2">Clear history?</AlertDialogTitle>
            <AlertDialogDescription as="p">Deletes all {{ historyCount }} saved tests. Export a CSV first if you want to keep them.</AlertDialogDescription>
            <div class="dialog-actions">
              <AlertDialogCancel class="button">Keep history</AlertDialogCancel>
              <AlertDialogAction class="button button-danger" @click="$emit('clear')">Clear history</AlertDialogAction>
            </div>
          </AlertDialogContent>
        </AlertDialogOverlay>
      </AlertDialogPortal>
    </AlertDialogRoot>
  </PopoverView>
</template>
