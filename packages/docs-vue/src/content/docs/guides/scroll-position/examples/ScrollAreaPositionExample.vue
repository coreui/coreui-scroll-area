<script setup lang="ts">
import { CScrollArea, type ScrollAreaHandle } from '@coreui/vue-scroll-area'
import '@coreui/scroll-area/styles.css'
import { ref, useTemplateRef } from 'vue'
const area = useTemplateRef<ScrollAreaHandle>('area')
const count = ref(10)
const offset = ref(0)
function measure() {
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
  >
    <ul class="mb-0">
      <li v-for="i in count" :key="i">Version {{ 51 - i }}</li>
    </ul>
  </CScrollArea>
  <button class="btn btn-primary btn-sm mt-2" type="button" @click="area?.viewport.scrollTo({ top: 0 })">
    Back to top
  </button>
  <span class="ms-2">{{ offset }} px</span>
  <span class="ms-2" role="status">{{ count }} of 50</span>
</template>
