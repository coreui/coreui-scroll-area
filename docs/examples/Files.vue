<script setup lang="ts">
import { CScrollArea, type ScrollAreaHandle } from '@coreui/vue-scroll-area'
import '@coreui/scroll-area/styles.css'
import { useTemplateRef } from 'vue'

const area = useTemplateRef<ScrollAreaHandle>('area')
</script>

<template>
  <CScrollArea
    ref="area"
    aria-label="Project files"
    orientation="vertical"
    :auto-hide="false"
    dir="ltr"
    style="height: 13rem"
  >
    <ul style="line-height: 2rem">
      <li>Design brief.pdf</li>
      <li>Cover photo.png</li>
      <li>Budget.xlsx</li>
      <li>Presentation.pptx</li>
      <li>Meeting notes.docx</li>
      <li>Interview.mp3</li>
      <li>Brand assets.zip</li>
      <li>Release notes.md</li>
    </ul>
  </CScrollArea>
  <button type="button" @click="area?.viewport.scrollTo({ top: 0 })">Back to top</button>
</template>
