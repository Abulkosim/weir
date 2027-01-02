<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import AppIcon from './AppIcon.vue'
import AppTooltip from './ui/AppTooltip.vue'
import MetaActions from './MetaActions.vue'
import PopoverView from './PopoverView.vue'
import { clock, errorCopy, estimateText, formatMb, shortcutKeys, summaryText, formatMbps, formatMs, meteredCopy, meteredLabel, relativeAge, server } from '../lib/format'
import { loadedMs, type View } from '../lib/model'
import { shareText } from '../lib/plan'

const props = defineProps<{ view: View; now: number; confirming?: boolean; updateAvailable?: boolean }>()
defineEmits<{ test: [confirmed: boolean]; dismiss: []; history: []; settings: []; check: []; copy: [text: string] }>()
const notNow = ref<HTMLButtonElement | null>(null)
const details = ref(false)
const stale = computed(() => props.view.last ? props.now - props.view.last.startedAtMs > 24 * 3_600_000 : false)
const metered = computed(() => props.view.network.metered)
const offline = computed(() => !props.view.network.online || props.view.outageSinceMs !== null)
const offlineSince = computed(() => props.view.network.offlineSinceMs ?? props.view.outageSinceMs)
const note = computed(() => metered.value ? `${meteredLabel[metered.value]} · ${estimateText(props.view.estimate)}` : estimateText(props.view.estimate))
watch(() => props.confirming, async open => {
  if (!open) return
  await nextTick()
  notNow.value?.focus()
})

const report = computed(() => props.view.last)
const failure = computed(() => props.view.failure)
const loaded = computed(() => report.value ? loadedMs(report.value) : null)
const downloadLabel = computed(() => report.value ? `Download ${formatMbps(report.value.download.mbps)} megabits per second` : '')
const varied = computed(() => report.value?.download.varied ? `Varied ${formatMbps(report.value.download.p10)}–${formatMbps(report.value.download.p90)} Mbps` : null)
const tone = { good: 'dot-accent', fair: 'dot-warning', poor: 'dot-danger' } as const
const meter = { good: '', fair: 'meter-warning', poor: 'meter-danger' } as const
const asking = computed(() => Boolean(props.confirming && metered.value && !offline.value))
</script>

<template>
  <PopoverView>
    <template #header>
      <span v-if="failure" class="status where"><span class="dot dot-danger"/><span class="where-text">Test failed · {{ clock(failure.atMs) }}</span></span>
      <span v-else-if="report" class="status where"><AppIcon v-if="report.scheduled" name="clock" :size="13"/><span v-else class="dot" :class="{ 'dot-warning': stale }"/><span class="where-text"><span v-if="report.scheduled" class="sr-only">Scheduled test, </span>Tested {{ relativeAge(report.startedAtMs, now) }} · {{ server(report.provider, report.colo) }}</span></span>
      <span v-else class="status where"><span class="dot dot-hollow"/><span class="where-text">Cloudflare speed test</span></span>
      <MetaActions :history="Boolean(view.historyCount)" :update-available="updateAvailable" @check="$emit('check')" @history="$emit('history')" @settings="$emit('settings')"/>
    </template>

    <p v-if="offline" class="banner banner-danger offline" role="status"><AppIcon name="offline" :size="14"/><span class="offline-text">{{ offlineSince ? `No internet since ${clock(offlineSince)}` : 'No internet' }}</span><button class="text-button" @click="$emit('check')">Check</button></p>

    <section v-if="failure" class="empty failure" role="alert">
      <span class="empty-glyph" aria-hidden="true"><AppIcon name="alert" :size="18"/></span>
      <h2>{{ errorCopy[failure.error].title }}</h2>
      <p>{{ errorCopy[failure.error].detail }}</p>
      <button class="text-button failure-check" @click="$emit('check')"><AppIcon name="pulse" :size="13"/>Check connection</button>
      <p v-if="report" class="previous">Last result {{ formatMbps(report.download.mbps) }} Mbps down · {{ relativeAge(report.startedAtMs, now) }}</p>
    </section>

    <template v-else-if="report">
      <section class="speed" aria-label="Last result">
        <h1 class="sr-only">Last result</h1>
        <p class="speed-label" aria-hidden="true">Download</p>
        <p class="speed-value"><span class="sr-only">{{ downloadLabel }}</span><span class="speed-number" aria-hidden="true">{{ formatMbps(report.download.mbps) }}</span><span class="speed-unit" aria-hidden="true">Mbps</span></p>
        <div v-if="view.plan?.download" class="plan-share">
          <div class="meter" :class="meter[view.plan.download.health]" aria-hidden="true"><span :style="{ width: `${Math.min(100, view.plan.download.percent)}%` }"/></div>
          <p class="speed-hint">{{ shareText(view.plan.download) }}</p>
        </div>
        <p v-if="varied" class="speed-hint">{{ varied }}</p>
        <p v-if="report.download.capped" class="speed-hint">Stopped at the data limit, speed may be higher</p>
        <p v-if="stale" class="speed-hint is-warning">Over a day old. Test again for a current number.</p>
      </section>

      <div class="group metrics">
        <div class="row metric">
          <span class="row-icon" aria-hidden="true"><AppIcon name="upload" :size="15"/></span>
          <div class="row-copy">
            <p class="row-title">Upload</p>
            <p v-if="!report.upload" class="row-hint">{{ report.uploadError ? errorCopy[report.uploadError].title : 'Not measured' }}</p>
            <p v-else-if="report.upload.rough" class="row-hint">Rough estimate</p>
            <p v-else-if="view.plan?.upload" class="row-hint" :class="{ 'is-warning': view.plan.upload.health !== 'good' }">{{ view.plan.upload.atLeast ? 'At least ' : '' }}{{ view.plan.upload.percent }}% of {{ view.plan.upload.paidMbps }} Mbps plan</p>
          </div>
          <p v-if="report.upload" class="metric-value">{{ formatMbps(report.upload.mbps) }}<small>Mbps</small></p>
          <p v-else class="metric-value is-empty">–</p>
        </div>
        <div class="row metric">
          <span class="row-icon" aria-hidden="true"><AppIcon name="pulse" :size="15"/></span>
          <div class="row-copy">
            <p class="row-title">Latency</p>
            <p class="row-hint">{{ !report.latency ? 'Not measured' : loaded === null ? 'Not measured under load' : `${formatMs(loaded)} ms under load` }}</p>
          </div>
          <p v-if="report.latency" class="metric-value">{{ formatMs(report.latency.medianMs) }}<small>ms</small></p>
          <p v-else class="metric-value is-empty">–</p>
        </div>
      </div>

      <div v-if="view.meaning" class="group verdict">
        <button class="row verdict-toggle" :aria-expanded="details" aria-controls="meaning-lines" @click="details = !details">
          <span class="dot" :class="tone[view.meaning.health]"/>
          <span class="row-copy verdict-text">{{ view.meaning.headline }}</span>
          <AppIcon class="verdict-chevron" name="chevron" :size="14"/>
        </button>
        <ul v-if="details" id="meaning-lines" class="meaning-lines">
          <li v-for="line in view.meaning.lines" :key="line.topic" class="meaning-line">
            <span class="meaning-topic">{{ line.topic }}</span>
            <span class="meaning-text">{{ line.text }}</span>
            <span class="dot" :class="tone[line.health]" role="img" :aria-label="line.health"/>
          </li>
          <li class="meaning-line">
            <span class="meaning-topic">Data</span>
            <span class="meaning-text">Used {{ formatMb(report.bytesUsed) }}</span>
            <button class="text-button meaning-copy" @click="$emit('copy', summaryText(report, view.meaning, view.plan))"><AppIcon name="copy" :size="13"/>Copy summary</button>
          </li>
        </ul>
      </div>
    </template>

    <section v-else class="empty never">
      <span class="empty-glyph" aria-hidden="true"><AppIcon name="weir" :size="20"/></span>
      <h2>Not tested yet</h2>
      <p>Measures download, upload and latency against Cloudflare. Takes about 20 seconds.</p>
    </section>

    <template #footer>
      <section v-if="asking && metered" class="confirm" role="alertdialog" aria-labelledby="confirm-title" aria-describedby="confirm-detail">
        <div class="confirm-copy">
          <p id="confirm-title" class="confirm-title">{{ meteredCopy[metered] }}</p>
          <p id="confirm-detail" class="confirm-detail">{{ estimateText(view.estimate) }} of your data.</p>
        </div>
        <div class="confirm-actions">
          <button ref="notNow" class="button" @click="$emit('dismiss')">Not now</button>
          <button class="button button-primary" @click="$emit('test', true)">Test anyway</button>
        </div>
      </section>
      <template v-else>
        <span class="status note" :class="{ 'is-warning': metered }"><span v-if="metered" class="dot dot-warning"/><span class="note-text">{{ note }}</span></span>
        <AppTooltip text="Run a speed test" :keys="shortcutKeys('T')"><button class="button button-primary test-button" :disabled="!view.network.online" aria-keyshortcuts="Control+T Meta+T" data-autofocus @click="$emit('test', false)">{{ failure ? 'Try again' : report ? 'Test again' : 'Test' }}</button></AppTooltip>
      </template>
    </template>
  </PopoverView>
</template>
