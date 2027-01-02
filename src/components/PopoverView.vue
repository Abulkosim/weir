<script setup lang="ts">
import { computed, inject, onBeforeUnmount, onMounted, ref } from 'vue'
import AppIcon from './AppIcon.vue'
import { fitKey, noticesKey } from '../lib/fit'

defineProps<{ scrollable?: boolean }>()
const scroller = ref<HTMLElement | null>(null)
const content = ref<HTMLElement | null>(null)
const fit = inject(fitKey, null)
const readNotices = inject(noticesKey, null)
const notices = computed(() => readNotices?.() ?? [])

onMounted(() => fit?.attach(scroller.value, content.value))
onBeforeUnmount(() => fit?.detach(content.value))
</script>

<template>
  <header class="popover-header view-header"><slot name="header"/></header>
  <main ref="scroller" class="view-scroll scroll" :tabindex="scrollable ? 0 : undefined">
    <div ref="content" class="popover-body view-body">
      <p v-for="notice in notices" :key="notice.text" class="banner view-notice" :class="{ 'banner-danger': notice.kind === 'error' }" :role="notice.kind === 'error' ? 'alert' : 'status'"><AppIcon name="alert" :size="14"/><span>{{ notice.text }}</span></p>
      <slot/>
    </div>
  </main>
  <footer v-if="$slots.footer" class="popover-footer view-footer"><slot name="footer"/></footer>
</template>
