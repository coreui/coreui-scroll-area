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
import type { ScrollArea, ScrollAreaEdge, ScrollAreaOptions } from '@coreui/scroll-area'
import {
  listenToEdges,
  mountScrollArea,
  type ScrollAreaHandle,
  viewportAttributes,
} from '@coreui/scroll-area/adapters'

export type { ScrollAreaEdge }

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
  readonly autoHideDelay = input(600)
  readonly orientation = input<NonNullable<ScrollAreaOptions['orientation']>>('both')
  readonly overflowEdgeThreshold = input(0)
  readonly scrollbarGutter = input<NonNullable<ScrollAreaOptions['scrollbarGutter']>>('overlay')
  readonly visibility = input<NonNullable<ScrollAreaOptions['visibility']>>()
  readonly edgeLeft = output<ScrollAreaEdge>()
  readonly edgeReached = output<ScrollAreaEdge>()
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
        autoHideDelay: this.autoHideDelay(),
        orientation: this.orientation(),
        overflowEdgeThreshold: this.overflowEdgeThreshold(),
        scrollbarGutter: this.scrollbarGutter(),
        visibility: this.visibility(),
      })
      this.area = instance
      const stop = listenToEdges(
        this.root.nativeElement,
        (edge) => this.edgeReached.emit(edge),
        (edge) => this.edgeLeft.emit(edge),
      )
      onCleanup(() => {
        stop()
        instance.dispose()
      })
    })
  }

  get viewport(): HTMLElement {
    return this.element().nativeElement
  }

  update(): void {
    this.area?.update()
  }
}
