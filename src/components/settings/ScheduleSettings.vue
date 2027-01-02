<script setup lang="ts">
import { computed } from 'vue'
import AppSelect from '../ui/AppSelect.vue'
import { monthlyText, nextText, scheduleOptions } from '../../lib/schedule'
import { scheduleSchema, type Schedule, type View } from '../../lib/model'
import { isWindows } from '../../lib/platform'

const props = defineProps<{ schedule: Schedule; estimate: View['estimate']; lastTestMs: number | null; now: number; metered: boolean }>()
const emit = defineEmits<{ save: [schedule: Schedule] }>()
const powerSaving = isWindows ? 'Battery Saver' : 'Low Power Mode'
const status = computed(() => [monthlyText(props.schedule, props.estimate), nextText(props.schedule, props.lastTestMs, props.now, props.metered)].filter(Boolean).join(' · '))

function choose(value: string): void {
  const parsed = scheduleSchema.safeParse(value)
  if (parsed.success && parsed.data !== props.schedule) emit('save', parsed.data)
}
</script>

<template>
  <section class="section">
    <div class="section-head"><h2 class="section-label">Scheduled tests</h2></div>
    <div class="group">
      <div class="row settings-row">
        <div class="row-copy"><p id="schedule-label" class="row-title">Test automatically</p><p class="row-hint">Never on a hotspot, a metered connection or in {{ powerSaving }}.</p></div>
        <AppSelect :model-value="schedule" :options="scheduleOptions" aria-labelledby="schedule-label" @update:model-value="choose"/>
      </div>
    </div>
    <p v-if="status" class="settings-caption" role="status">{{ status }}</p>
  </section>
</template>
