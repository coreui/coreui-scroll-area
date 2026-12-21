# @coreui/vue-scroll-area

For Vue 3.5. Install the matching `@coreui/scroll-area` package alongside this adapter. Import the shared stylesheet once in your app.

```vue
<script setup lang="ts">
import { CScrollArea, type ScrollAreaHandle } from '@coreui/vue-scroll-area'
import '@coreui/scroll-area/styles.css'
import { useTemplateRef } from 'vue'

defineProps<{ items: string[] }>()
const area = useTemplateRef<ScrollAreaHandle>('area')
</script>

<template>
  <button @click="area?.viewport.scrollTo({ top: 0 })">Back to top</button>
  <CScrollArea ref="area" aria-label="Activity" orientation="vertical" style="height: 16rem"
    @scroll="console.log($event.timeStamp)">
    <ul><li v-for="item in items" :key="item">{{ item }}</li></ul>
  </CScrollArea>
</template>
```

## Options and access

- Set a height or constrain the root in a flex or grid layout. Classes and styles apply to the root.
- `orientation` defaults to `both`. Use `vertical` or `horizontal` only if the content fits along the other axis.
- Scrollbars appear on hover, focus, scroll or drag. Use `:auto-hide="false"` to keep them visible whenever content overflows.
- Use `aria-label` or `aria-labelledby` to name the focusable viewport. A reference to a heading takes precedence over a direct label.
- `@scroll` receives the original native `Event`. After mounting, use `area.value.viewport` to read or change the scroll position. Call `area.value.update()` after a direction change or when overflow changes without a resize.

Changing options keeps the same viewport. Server rendering produces native scrollable markup. The component attaches the scrollbars in the browser and disposes them on removal.
