<script setup lang="ts">
import { CScrollArea } from '@coreui/vue-scroll-area'
import '@coreui/scroll-area/styles.css'
import { ref } from 'vue'
const visibility = ref<'hover' | 'scroll' | 'auto' | 'always'>('hover')
const delay = ref(600)
const size = ref(0)
const drag = ref(true)
const click = ref(true)
const rtl = ref(false)
const stable = ref(false)
const count = ref(8)
</script>
<template>
  <div class="d-flex flex-wrap align-items-center gap-3 mb-3">
    <label
      >Visibility<select class="form-select form-select-sm" v-model="visibility">
        <option value="hover">hover</option>
        <option value="scroll">scroll</option>
        <option value="auto">auto</option>
        <option value="always">always</option>
      </select></label
    >
    <label
      >Hide delay<select class="form-select form-select-sm" v-model.number="delay">
        <option value="0">0 ms</option>
        <option value="300">300 ms</option>
        <option value="600">600 ms</option>
        <option value="1200">1200 ms</option>
      </select></label
    >
    <label
      >Thumb length<select class="form-select form-select-sm" v-model.number="size">
        <option value="0">Automatic</option>
        <option value="24">24 px</option>
        <option value="48">48 px</option>
      </select></label
    >
    <label><input class="form-check-input" type="checkbox" v-model="drag" /> Drag thumb</label>
    <label><input class="form-check-input" type="checkbox" v-model="click" /> Click track</label>
    <button type="button" class="btn btn-outline-primary btn-sm" @click="count = 2">Short list</button>
    <label><input class="form-check-input" type="checkbox" v-model="stable" /> Reserve space</label>
    <label><input class="form-check-input" type="checkbox" v-model="rtl" /> RTL</label>
    <button class="btn btn-outline-primary btn-sm" type="button" @click="count++">Add item</button>
    <button class="btn btn-outline-primary btn-sm" type="button" @click="count = 8">Reset</button>
  </div>
  <CScrollArea
    aria-label="Queue"
    :visibility="visibility"
    :auto-hide-delay="delay"
    :min-thumb-size="size || 24"
    :max-thumb-size="size"
    :thumb-drag="drag"
    :track-click="click"
    :dir="rtl ? 'rtl' : 'ltr'"
    orientation="vertical"
    :scrollbar-gutter="stable ? 'stable' : 'overlay'"
    class="border rounded"
    style="height: 10rem"
  >
    <ol class="py-2 mb-0" style="line-height: 2rem">
      <li v-for="i in count" :key="i">Task {{ i }}</li>
    </ol>
  </CScrollArea>
</template>
