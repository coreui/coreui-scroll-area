import { Component, signal } from '@angular/core'
import { ScrollAreaComponent } from '@coreui/angular-scroll-area'
@Component({
  selector: 'docs-scroll-area-position',
  imports: [ScrollAreaComponent],
  template: ` <c-scroll-area
      #area
      ariaLabel="History"
      orientation="vertical"
      class="border rounded"
      style="height: 8rem"
      (viewportScroll)="measure(area.viewport)"
    >
      <ul class="mb-0">
        @for (version of versions; track version) {
          <li>Version {{ version }}</li>
        }
      </ul>
    </c-scroll-area>
    <button
      class="btn btn-primary btn-sm mt-2"
      type="button"
      (click)="area.viewport.scrollTo({ top: 0 })"
    >
      Back to top
    </button>
    <span class="ms-2">{{ offset() }} px</span>`,
})
export class ScrollAreaPositionExample {
  readonly versions = Array.from({ length: 10 }, (_, i) => 10 - i)
  readonly offset = signal(0)
  measure(viewport: HTMLElement) {
    this.offset.set(Math.round(viewport.scrollTop))
  }
}
