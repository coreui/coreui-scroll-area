<script setup lang="ts">
import { CScrollArea, type ScrollAreaHandle } from '@coreui/vue-scroll-area'
import '@coreui/scroll-area/styles.css'
import { ref, useTemplateRef } from 'vue'
const area = useTemplateRef<ScrollAreaHandle>('area')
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
    @scroll="measure"
  >
    <ul class="mb-0">
      <li v-for="i in 10" :key="i">Version {{ 11 - i }}</li>
    </ul>
  </CScrollArea>
  <button class="btn btn-primary btn-sm mt-2" type="button" @click="area?.viewport.scrollTo({ top: 0 })">
    Back to top
  </button>
  <span class="ms-2">{{ offset }} px</span>
</template>
