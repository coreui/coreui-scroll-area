import { Component } from '@angular/core'
import { ScrollAreaComponent } from '@coreui/angular-scroll-area'
import { CScrollArea, type ScrollAreaEdge, type ScrollAreaHandle } from '@coreui/react-scroll-area'
import { CScrollArea as VueScrollArea } from '@coreui/vue-scroll-area'
import { createRef } from 'react'
import { createRoot } from 'react-dom/client'
import { h, ref } from 'vue'

function edge(value: ScrollAreaEdge) {
  return value
}

function scroll(event: Event) {
  return event.target
}

function reset(area: ScrollAreaHandle) {
  area.update()
  area.scrollToEdge('end', 'instant')
  const progress: { x: number; y: number } = area.getScrollProgress()
  return progress
}

const react = createRef<ScrollAreaHandle>()
createRoot(document.body).render(
  <CScrollArea
    ref={react}
    visibility="scroll"
    autoHideDelay={250}
    minThumbSize={12}
    maxThumbSize={90}
    thumbDrag={false}
    trackClick={false}
    onEdgeReached={edge}
    onEdgeLeft={edge}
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
    visibility: 'auto',
    autoHideDelay: 250,
    minThumbSize: 12,
    maxThumbSize: 90,
    thumbDrag: false,
    trackClick: false,
    onEdgeLeft: edge,
    onEdgeReached: edge,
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
      visibility="always"
      [autoHideDelay]="250"
      [minThumbSize]="12"
      [maxThumbSize]="90"
      [thumbDrag]="false"
      [trackClick]="false"
      (edgeReached)="edge($event)"
      (edgeLeft)="edge($event)"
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
  readonly edge = edge
  readonly reset = reset
  readonly scroll = scroll
}
