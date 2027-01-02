<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{ samples: number[]; spanMs: number; tickMs?: number }>()
const width = 300
const height = 56

const points = computed(() => {
  const tick = props.tickMs ?? 100
  const top = Math.max(1, ...props.samples) * 1.15
  return props.samples.map((value, index) => [
    Math.min(width, (index * tick / props.spanMs) * width),
    height - (value / top) * (height - 4),
  ] as const)
})
const line = computed(() => points.value.map(([x, y], index) => `${index ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' '))
const area = computed(() => {
  const last = points.value.at(-1)
  return last ? `${line.value} L${last[0].toFixed(1)} ${height} L0 ${height} Z` : ''
})
const head = computed(() => points.value.at(-1) ?? null)
</script>

<template>
  <svg class="live-chart" :viewBox="`0 0 ${width} ${height}`" preserveAspectRatio="none" aria-hidden="true">
    <line class="live-base" x1="0" :x2="width" :y1="height - .5" :y2="height - .5" vector-effect="non-scaling-stroke"/>
    <path v-if="area" class="live-area" :d="area"/>
    <path v-if="line" class="live-line" :d="line" vector-effect="non-scaling-stroke"/>
  </svg>
  <span v-if="head" class="live-head" :style="{ left: `${head[0] / width * 100}%`, top: `${head[1] / height * 100}%` }" aria-hidden="true"/>
</template>
