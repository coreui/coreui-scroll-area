import {
  isDelay,
  isGutter,
  isOrientation,
  isThreshold,
  isVisibility,
  readOptions,
  type ResolvedOptions,
  validLimits,
} from './options.js'
import { type EdgeChange, Scrollbar } from './scrollbar.js'

export type ScrollAreaEdge = 'top' | 'bottom' | 'start' | 'end'

export interface ScrollAreaOptions {
  autoHideDelay?: number
  maxThumbSize?: number
  minThumbSize?: number
  orientation?: 'vertical' | 'horizontal' | 'both'
  overflowEdgeThreshold?: number
  scrollbarGutter?: 'overlay' | 'stable'
  thumbDrag?: boolean
  trackClick?: boolean
  visibility?: 'hover' | 'scroll' | 'auto' | 'always'
}

const instances = new WeakMap<HTMLElement, ScrollArea>()
const scrollEndDelay = 600

export class ScrollArea {
  readonly viewport: HTMLElement
  readonly #root: HTMLElement
  readonly #tabIndex: string | null
  #bars: Scrollbar[] = []
  #barEvents = new AbortController()
  readonly #observer: ResizeObserver
  readonly #mutations: MutationObserver
  readonly #events = new AbortController()
  readonly #options: ResolvedOptions
  readonly #changes: EdgeChange[] = []
  #scrollTimer?: number
  #hideTimer?: number
  #frame = 0
  #dragging: Scrollbar | undefined

  static getOrCreateInstance(root: HTMLElement, options?: ScrollAreaOptions): ScrollArea {
    return instances.get(root) ?? new ScrollArea(root, options)
  }

  constructor(root: HTMLElement, options: ScrollAreaOptions = {}) {
    if (!root?.classList?.contains('scroll-area') || instances.has(root)) {
      throw new TypeError('Expected an uninitialized .scroll-area')
    }
    const viewport = root.firstElementChild
    const content = viewport?.firstElementChild
    if (
      !viewport?.classList.contains('scroll-area-viewport') ||
      !content?.classList.contains('scroll-area-content') ||
      root.childElementCount !== 1 ||
      viewport.childElementCount !== 1 ||
      !(viewport instanceof root.ownerDocument.defaultView!.HTMLElement)
    ) {
      throw new TypeError('Expected .scroll-area > .scroll-area-viewport > .scroll-area-content')
    }

    this.#options = readOptions(root.dataset, options)
    this.#root = root
    this.viewport = viewport
    this.#tabIndex = viewport.getAttribute('tabindex')
    const { signal } = this.#events
    root.dataset.scrollbarVisibility = this.#options.visibility
    root.dataset.scrollbarGutter = this.#options.scrollbarGutter
    this.#observer = new ResizeObserver(this.#schedule)
    this.#observer.observe(viewport)
    this.#observer.observe(content)
    this.#mountBars()
    instances.set(root, this)
    this.#mutations = new MutationObserver((records) => {
      if (records.some(({ target }) => content.contains(target)) || this.#directionChanged) {
        this.#schedule()
      }
    })
    this.#mutations.observe(content, {
      subtree: true,
      childList: true,
      characterData: true,
      attributeFilter: ['class', 'style', 'hidden', 'open', 'dir', 'height', 'width'],
    })
    for (let node: Element | null = viewport; node; node = node.parentElement) {
      this.#mutations.observe(node, { attributeFilter: ['dir', 'class', 'style'] })
    }
    content.addEventListener('load', this.#schedule, { capture: true, signal })

    viewport.addEventListener(
      'scroll',
      () => {
        const remeasure = this.#directionChanged || this.#bars.some((bar) => bar.rangeChanged)
        root.toggleAttribute('data-scrolling', true)
        window.clearTimeout(this.#scrollTimer)
        this.#scrollTimer = window.setTimeout(
          () => root.removeAttribute('data-scrolling'),
          scrollEndDelay,
        )
        this.#activity()
        if (remeasure) {
          this.update()
          return
        }
        for (const bar of this.#bars) bar.position(this.#changes)
        this.#notify()
      },
      { signal, passive: true },
    )
    for (const event of ['pointerenter', 'pointerleave', 'focusin', 'focusout']) {
      root.addEventListener(
        event,
        () => {
          if (this.#options.visibility === 'hover') this.#activity()
        },
        { signal },
      )
    }
    this.update()
    this.#visibility()
  }

  getScrollProgress(): { x: number; y: number } {
    const progress = { x: 0, y: 0 }
    if (!this.#events.signal.aborted) {
      for (const bar of this.#bars) progress[bar.axis] = bar.progress
    }
    return progress
  }

  scrollToEdge(edge: ScrollAreaEdge, behavior: ScrollBehavior = 'auto'): void {
    if (edge !== 'top' && edge !== 'bottom' && edge !== 'start' && edge !== 'end')
      throw new TypeError('edge must be top, bottom, start or end')
    if (behavior !== 'auto' && behavior !== 'instant' && behavior !== 'smooth')
      throw new TypeError('behavior must be auto, instant or smooth')
    if (this.#events.signal.aborted) return
    const { viewport } = this
    const { orientation } = this.#options
    if (edge === 'top' || edge === 'bottom') {
      if (orientation !== 'horizontal')
        viewport.scrollTo({ top: edge === 'top' ? 0 : viewport.scrollHeight, behavior })
    } else if (orientation !== 'vertical') {
      const rtl = getComputedStyle(viewport).direction === 'rtl'
      viewport.scrollTo({
        left: edge === 'start' ? 0 : rtl ? -viewport.scrollWidth : viewport.scrollWidth,
        behavior,
      })
    }
  }

  setOrientation(value: NonNullable<ScrollAreaOptions['orientation']>): void {
    if (!isOrientation(value)) throw new TypeError('orientation must be vertical, horizontal or both')
    if (this.#events.signal.aborted || this.#options.orientation === value) return
    this.#options.orientation = value
    this.#barEvents.abort()
    this.#barEvents = new AbortController()
    for (const bar of this.#bars) {
      this.#observer.unobserve(bar.track)
      bar.dispose()
    }
    this.#mountBars()
    this.#measure('reset')
  }

  setScrollbarGutter(value: NonNullable<ScrollAreaOptions['scrollbarGutter']>): void {
    if (!isGutter(value)) throw new TypeError('scrollbarGutter must be overlay or stable')
    if (this.#events.signal.aborted || this.#options.scrollbarGutter === value) return
    this.#dragging?.stop()
    this.#options.scrollbarGutter = value
    this.#root.dataset.scrollbarGutter = value
    this.#measure('reset')
  }

  setOverflowEdgeThreshold(value: number): void {
    if (!isThreshold(value))
      throw new TypeError('overflowEdgeThreshold must be a non-negative finite number')
    if (this.#events.signal.aborted || this.#options.overflowEdgeThreshold === value) return
    this.#options.overflowEdgeThreshold = value
    this.#measure('reset')
  }

  setThumbSizeLimits(min: number, max: number): void {
    if (!validLimits(min, max)) throw new TypeError('Invalid minThumbSize or maxThumbSize')
    if (
      this.#events.signal.aborted ||
      (min === this.#options.minThumbSize && max === this.#options.maxThumbSize)
    )
      return
    this.#dragging?.stop()
    this.#options.minThumbSize = min
    this.#options.maxThumbSize = max
    this.#measure('visual')
  }

  setMinThumbSize(value: number): void {
    this.setThumbSizeLimits(value, this.#options.maxThumbSize)
  }

  setMaxThumbSize(value: number): void {
    this.setThumbSizeLimits(this.#options.minThumbSize, value)
  }

  setVisibility(value: NonNullable<ScrollAreaOptions['visibility']>): void {
    if (!isVisibility(value)) throw new TypeError('visibility must be hover, scroll, auto or always')
    if (this.#events.signal.aborted || this.#options.visibility === value) return
    this.#dragging?.stop()
    window.clearTimeout(this.#hideTimer)
    this.#options.visibility = value
    this.#root.dataset.scrollbarVisibility = value
    this.#visibility()
    this.#measure('visual')
  }

  setAutoHideDelay(value: number): void {
    if (!isDelay(value)) throw new TypeError('autoHideDelay must be between 0 and 2147483647 ms')
    if (this.#events.signal.aborted || this.#options.autoHideDelay === value) return
    this.#options.autoHideDelay = value
    if (this.#root.hasAttribute('data-scroll-visible')) this.#activity()
  }

  enableThumbDrag(): void {
    this.#options.thumbDrag = true
  }

  disableThumbDrag(): void {
    if (!this.#options.thumbDrag) return
    this.#options.thumbDrag = false
    this.#dragging?.stop('thumb')
  }

  enableTrackClick(): void {
    this.#options.trackClick = true
  }

  disableTrackClick(): void {
    if (!this.#options.trackClick) return
    this.#options.trackClick = false
    this.#dragging?.stop('page')
  }

  update(): void {
    this.#measure('update')
  }

  dispose(): void {
    if (this.#events.signal.aborted) return
    this.#events.abort()
    this.#barEvents.abort()
    this.#changes.length = 0
    this.#observer.disconnect()
    this.#mutations.disconnect()
    cancelAnimationFrame(this.#frame)
    window.clearTimeout(this.#scrollTimer)
    window.clearTimeout(this.#hideTimer)
    for (const bar of this.#bars) bar.dispose()
    instances.delete(this.#root)
    for (const attr of [
      'scroll-area',
      'scrollbar-gutter',
      'scrollbar-visibility',
      'scroll-rtl',
      'overflow-x',
      'overflow-y',
      'scrolling',
      'dragging',
      'scroll-visible',
    ]) {
      this.#root.removeAttribute('data-' + attr)
    }
    if (this.#tabIndex === null) this.viewport.removeAttribute('tabindex')
    else this.viewport.setAttribute('tabindex', this.#tabIndex)
  }

  #mountBars(): void {
    const { orientation } = this.#options
    this.#root.dataset.scrollArea = orientation
    const directions = ['vertical', 'horizontal'] as const
    this.#bars = directions
      .filter((axis) => orientation === 'both' || orientation === axis)
      .map(
        (axis) =>
          new Scrollbar(
            this.viewport,
            axis,
            this.#options,
            this.#barEvents.signal,
            this.#capture,
            this.#pan,
          ),
      )
    for (const bar of this.#bars) {
      this.#root.append(bar.track)
      this.#observer.observe(bar.track)
    }
  }

  #measure(mode: 'update' | 'reset' | 'visual'): void {
    if (this.#events.signal.aborted) return
    if (mode === 'reset') this.#changes.length = 0
    const viewport = this.viewport
    const root = this.#root
    const rtl = getComputedStyle(viewport).direction === 'rtl'
    const x =
      this.#options.orientation !== 'vertical' &&
      viewport.clientWidth > 0 &&
      viewport.scrollWidth > viewport.clientWidth
    const y =
      this.#options.orientation !== 'horizontal' &&
      viewport.clientHeight > 0 &&
      viewport.scrollHeight > viewport.clientHeight
    root.toggleAttribute('data-scroll-rtl', rtl)
    root.toggleAttribute('data-overflow-x', x)
    root.toggleAttribute('data-overflow-y', y)
    if (this.#tabIndex === null || this.#tabIndex === '0') viewport.tabIndex = x || y ? 0 : -1
    const changes = mode === 'visual' ? undefined : this.#changes
    for (const bar of this.#bars) bar.measure(rtl, changes, mode === 'reset')
    if (mode === 'update') this.#notify()
  }

  get #directionChanged(): boolean {
    return (
      (getComputedStyle(this.viewport).direction === 'rtl') !==
      this.#root.hasAttribute('data-scroll-rtl')
    )
  }

  #notify(): void {
    while (this.#changes.length && !this.#events.signal.aborted) {
      const { edge, reached } = this.#changes.shift()!
      const name = reached ? 'edgeReached.coreui.scroll-area' : 'edgeLeft.coreui.scroll-area'
      this.#root.dispatchEvent(new CustomEvent(name, { detail: { edge } }))
    }
  }

  #schedule = (): void => {
    if (this.#frame || this.#events.signal.aborted) return
    this.#frame = requestAnimationFrame(() => {
      this.#frame = 0
      this.update()
    })
  }

  #capture = (bar: Scrollbar, active: boolean): boolean => {
    if (active && this.#dragging) return false
    this.#dragging = active ? bar : undefined
    this.#root.toggleAttribute('data-dragging', active)
    if (!this.#events.signal.aborted) this.#activity()
    return true
  }

  #pan = (dx: number, dy: number, unit = 0): boolean => {
    let consumed = false
    for (const bar of this.#bars) {
      if (bar.pan(dx, dy, unit)) consumed = true
    }
    return consumed
  }

  #activity(): void {
    if (this.#options.visibility === 'auto' || this.#options.visibility === 'always') return
    window.clearTimeout(this.#hideTimer)
    this.#root.toggleAttribute('data-scroll-visible', true)
    this.#hideTimer = window.setTimeout(() => this.#visibility(), this.#options.autoHideDelay)
  }

  #visibility(): void {
    this.#root.toggleAttribute(
      'data-scroll-visible',
      this.#options.visibility === 'auto' ||
        this.#options.visibility === 'always' ||
        !!this.#dragging ||
        (this.#options.visibility === 'hover' && this.#root.matches(':hover, :focus-within')),
    )
  }
}
