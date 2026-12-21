<script setup lang="ts">
import { CScrollArea, type ScrollAreaHandle } from '@coreui/vue-scroll-area'
import '@coreui/scroll-area/styles.css'
import { ref, useTemplateRef } from 'vue'
const area = useTemplateRef<ScrollAreaHandle>('area')
const count = ref(10)
const offset = ref(0)
const progress = ref(0)
function measure() {
  progress.value = Math.round(area.value!.getScrollProgress().y * 100)
  offset.value = Math.round(area.value!.viewport.scrollTop)
}
</script>
<template>
  <CScrollArea
    ref="area"
    aria-label="History"
    orientation="vertical"
    class="border rounded"
    style="height: 8rem"
    @edge-reached="
      (edge) => {
        if (edge === 'bottom') count = Math.min(count + 10, 50)
      }
    "
    @scroll="measure"
    @edge-left="measure"
  >
    <ul class="mb-0">
      <li v-for="i in count" :key="i">Version {{ 51 - i }}</li>
    </ul>
  </CScrollArea>
  <button class="btn btn-primary btn-sm mt-2" type="button" @click="area?.scrollToEdge('top')">
    Back to top
  </button>
  <button
    type="button"
    class="btn btn-outline-primary btn-sm ms-2 mt-2"
    @click="area?.scrollToEdge('bottom')"
  >
    Go to bottom
  </button>
  <span class="ms-2">{{ progress }}%</span>
  <span class="ms-2">{{ offset }} px</span>
  <span class="ms-2" role="status">{{ count }} of 50</span>
</template>
