import {
  afterRenderEffect,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  input,
  output,
  viewChild,
} from '@angular/core'
import type { ScrollArea, ScrollAreaOptions } from '@coreui/scroll-area'
import { mountScrollArea, type ScrollAreaHandle, viewportAttributes } from '@coreui/scroll-area/adapters'

@Component({
  selector: 'c-scroll-area',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'scroll-area' },
  template: `
    <div
      #viewport
      class="scroll-area-viewport"
      tabindex="0"
      [attr.aria-label]="attributes()['aria-label']"
      [attr.aria-labelledby]="attributes()['aria-labelledby']"
      [attr.role]="attributes().role"
      (scroll)="viewportScroll.emit($event)"
    >
      <div class="scroll-area-content"><ng-content /></div>
    </div>
  `,
})
export class ScrollAreaComponent implements ScrollAreaHandle {
  readonly ariaLabel = input<string>()
  readonly ariaLabelledby = input<string>()
  readonly autoHide = input(true, { transform: booleanAttribute })
  readonly orientation = input<NonNullable<ScrollAreaOptions['orientation']>>('both')
  readonly overflowEdgeThreshold = input(0)
  readonly scrollbarGutter = input<NonNullable<ScrollAreaOptions['scrollbarGutter']>>('overlay')
  readonly viewportScroll = output<Event>()

  private readonly root = inject<ElementRef<HTMLElement>>(ElementRef)
  private readonly element = viewChild.required<ElementRef<HTMLElement>>('viewport')
  private area?: ScrollArea

  protected readonly attributes = computed(() =>
    viewportAttributes(this.ariaLabel(), this.ariaLabelledby()),
  )

  constructor() {
    afterRenderEffect((onCleanup) => {
      const instance = mountScrollArea(this.root.nativeElement, {
        autoHide: this.autoHide(),
        orientation: this.orientation(),
        overflowEdgeThreshold: this.overflowEdgeThreshold(),
        scrollbarGutter: this.scrollbarGutter(),
      })
      this.area = instance
      onCleanup(() => instance.dispose())
    })
  }

  get viewport(): HTMLElement {
    return this.element().nativeElement
  }

  update(): void {
    this.area?.update()
  }
}
