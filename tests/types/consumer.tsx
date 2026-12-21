import { Component } from '@angular/core'
import { ScrollAreaComponent } from '@coreui/angular-scroll-area'
import { CScrollArea, type ScrollAreaHandle } from '@coreui/react-scroll-area'
import { CScrollArea as VueScrollArea } from '@coreui/vue-scroll-area'
import { createRef } from 'react'
import { createRoot } from 'react-dom/client'
import { h, ref } from 'vue'

function scroll(event: Event) {
  return event.target
}

function reset(area: ScrollAreaHandle) {
  area.update()
  area.viewport.scrollTo({ top: 0 })
}

const react = createRef<ScrollAreaHandle>()
createRoot(document.body).render(
  <CScrollArea
    ref={react}
    onScroll={scroll}
    ariaLabel="Updates"
    orientation="vertical"
    scrollbarGutter="stable"
    overflowEdgeThreshold={12}
  >
    First
  </CScrollArea>,
)
if (react.current) reset(react.current)

const vue = ref<InstanceType<typeof VueScrollArea>>()
h(
  VueScrollArea,
  {
    ref: vue,
    onScroll: scroll,
    ariaLabel: 'Updates',
    orientation: 'vertical',
    scrollbarGutter: 'stable',
    overflowEdgeThreshold: 12,
  },
  () => 'First',
)
if (vue.value) reset(vue.value)

@Component({
  selector: 'test-consumer',
  imports: [ScrollAreaComponent],
  template: `
    <c-scroll-area
      #area
      (viewportScroll)="scroll($event)"
      ariaLabel="Updates"
      orientation="vertical"
      scrollbarGutter="stable"
      [overflowEdgeThreshold]="12"
    >
      First
    </c-scroll-area>
    <button (click)="reset(area)">Reset</button>
  `,
})
export class Consumer {
  readonly reset = reset
  readonly scroll = scroll
}
