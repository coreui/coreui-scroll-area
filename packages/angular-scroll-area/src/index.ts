import {
  afterNextRender,
  afterRenderEffect,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  input,
  output,
  Renderer2,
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
  readonly maxThumbSize = input(0)
  readonly minThumbSize = input(24)
  readonly orientation = input<NonNullable<ScrollAreaOptions['orientation']>>('both')
  readonly overflowEdgeThreshold = input(0)
  readonly scrollbarGutter = input<NonNullable<ScrollAreaOptions['scrollbarGutter']>>('overlay')
  readonly thumbDrag = input(true, { transform: booleanAttribute })
  readonly trackClick = input(true, { transform: booleanAttribute })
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
    const destroyRef = inject(DestroyRef)
    const renderer = inject(Renderer2)
    destroyRef.onDestroy(() => this.area?.dispose())
    afterNextRender(() => {
      destroyRef.onDestroy(
        renderer.listen(this.viewport, 'scroll', (event: Event) => this.viewportScroll.emit(event)),
      )
      destroyRef.onDestroy(
        listenToEdges(
          this.root.nativeElement,
          (edge) => this.edgeReached.emit(edge),
          (edge) => this.edgeLeft.emit(edge),
        ),
      )
    })
    afterRenderEffect(() => {
      this.area = mountScrollArea(
        this.root.nativeElement,
        {
          autoHide: this.autoHide(),
          autoHideDelay: this.autoHideDelay(),
          maxThumbSize: this.maxThumbSize(),
          minThumbSize: this.minThumbSize(),
          orientation: this.orientation(),
          overflowEdgeThreshold: this.overflowEdgeThreshold(),
          scrollbarGutter: this.scrollbarGutter(),
          thumbDrag: this.thumbDrag(),
          trackClick: this.trackClick(),
          visibility: this.visibility(),
        },
        this.area,
      )
    })
  }

  get viewport(): HTMLElement {
    return this.element().nativeElement
  }

  getScrollProgress(): { x: number; y: number } {
    return this.area?.getScrollProgress() ?? { x: 0, y: 0 }
  }
  scrollToEdge(edge: ScrollAreaEdge, behavior?: ScrollBehavior): void {
    this.area?.scrollToEdge(edge, behavior)
  }

  update(): void {
    this.area?.update()
  }
}
