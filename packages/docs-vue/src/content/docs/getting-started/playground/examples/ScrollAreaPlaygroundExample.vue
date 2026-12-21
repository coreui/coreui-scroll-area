<script setup lang="ts">
import { CScrollArea } from '@coreui/vue-scroll-area'
import '@coreui/scroll-area/styles.css'
import { ref } from 'vue'
const hide = ref(false)
const count = ref(8)
</script>
<template>
  <div class="d-flex flex-wrap align-items-center gap-3 mb-3">
    <label><input class="form-check-input" type="checkbox" v-model="hide" /> Auto-hide</label>
    <button class="btn btn-outline-primary btn-sm" type="button" @click="count++">Add item</button>
    <button class="btn btn-outline-primary btn-sm" type="button" @click="count = 8">Reset</button>
  </div>
  <CScrollArea
    aria-label="Queue"
    :auto-hide="hide"
    orientation="vertical"
    class="border rounded"
    style="height: 10rem"
  >
    <ol class="py-2 mb-0" style="line-height: 2rem">
      <li v-for="i in count" :key="i">Task {{ i }}</li>
    </ol>
  </CScrollArea>
</template>
