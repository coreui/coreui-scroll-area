<script setup lang="ts">
import { CScrollArea } from '@coreui/vue-scroll-area'
import '@coreui/scroll-area/styles.css'
</script>
<template>
  <CScrollArea
    aria-label="Activity"
    class="border rounded themed-area"
    style="height: 9rem"
    :auto-hide="false"
    orientation="vertical"
    :overflow-edge-threshold="8"
    scrollbar-gutter="stable"
    ><ol class="mb-0 py-2" style="line-height: 2rem">
      <li>Draft created</li>
      <li>Images uploaded</li>
      <li>Review requested</li>
      <li>Revision submitted</li>
      <li>Changes approved</li>
      <li>Draft published</li>
    </ol></CScrollArea
  >
</template>
