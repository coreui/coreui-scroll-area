import { isGutter, isOrientation, isThreshold } from './options.js'
import { Scrollbar } from './scrollbar.js'

export interface ScrollAreaOptions {
  autoHide?: boolean
  orientation?: 'vertical' | 'horizontal' | 'both'
  overflowEdgeThreshold?: number
  scrollbarGutter?: 'overlay' | 'stable'
}

const instances = new WeakMap<HTMLElement, ScrollArea>()
const delay = 600

export class ScrollArea {
  readonly viewport: HTMLElement
  readonly #root: HTMLElement
  readonly #bars: Scrollbar[]
  readonly #observer: ResizeObserver
  readonly #mutations: MutationObserver
  readonly #events = new AbortController()
  readonly #autoHide: boolean
  readonly #orientation: NonNullable<ScrollAreaOptions['orientation']>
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

    const { coreuiAutoHide, coreuiOrientation, coreuiOverflowEdgeThreshold, coreuiScrollbarGutter } =
      root.dataset
    let autoHide = options.autoHide
    if (autoHide === undefined) {
      if (coreuiAutoHide !== undefined && coreuiAutoHide !== 'true' && coreuiAutoHide !== 'false') {
        throw new TypeError('data-coreui-auto-hide must be true or false')
      }
      autoHide = coreuiAutoHide !== 'false'
    }
    const {
      orientation = coreuiOrientation ?? 'both',
      overflowEdgeThreshold: threshold = coreuiOverflowEdgeThreshold === undefined
        ? 0
        : Number(coreuiOverflowEdgeThreshold.trim() || NaN),
      scrollbarGutter: gutter = coreuiScrollbarGutter ?? 'overlay',
    } = options
    if (!isThreshold(threshold))
      throw new TypeError('overflowEdgeThreshold must be a non-negative finite number')
    if (!isGutter(gutter)) throw new TypeError('scrollbarGutter must be overlay or stable')
    if (typeof autoHide !== 'boolean') throw new TypeError('autoHide must be a boolean')
    if (!isOrientation(orientation)) {
      throw new TypeError('orientation must be vertical, horizontal or both')
    }

    this.#root = root
    this.viewport = viewport
    this.#autoHide = autoHide
    this.#orientation = orientation
    const { signal } = this.#events
    const directions = ['vertical', 'horizontal'] as const
    this.#bars = directions
      .filter((axis) => orientation === 'both' || orientation === axis)
      .map((axis) => new Scrollbar(viewport, axis, threshold, signal, this.#capture, this.#pan))

    root.dataset.scrollArea = orientation
    root.dataset.scrollbarGutter = gutter
    root.append(...this.#bars.map((bar) => bar.track))
    instances.set(root, this)
    this.#observer = new ResizeObserver(this.#schedule)
    for (const element of [viewport, content, ...this.#bars.map((bar) => bar.track)]) {
      this.#observer.observe(element)
    }

    this.#mutations = new MutationObserver((records) => {
      if (
        records.some(({ target }) => content.contains(target)) ||
        (getComputedStyle(viewport).direction === 'rtl') !== root.hasAttribute('data-scroll-rtl')
      ) {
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
        for (const bar of this.#bars) bar.position()
        root.toggleAttribute('data-scrolling', true)
        window.clearTimeout(this.#scrollTimer)
        this.#scrollTimer = window.setTimeout(() => root.removeAttribute('data-scrolling'), delay)
        this.#activity()
      },
      { signal, passive: true },
    )
    for (const event of ['pointerenter', 'pointerleave', 'focusin', 'focusout']) {
      root.addEventListener(event, () => this.#activity(), { signal })
    }
    this.update()
    this.#visibility()
  }

  update(): void {
    if (this.#events.signal.aborted) return
    const viewport = this.viewport
    const root = this.#root
    const rtl = getComputedStyle(viewport).direction === 'rtl'
    const x =
      this.#orientation !== 'vertical' &&
      viewport.clientWidth > 0 &&
      viewport.scrollWidth > viewport.clientWidth
    const y =
      this.#orientation !== 'horizontal' &&
      viewport.clientHeight > 0 &&
      viewport.scrollHeight > viewport.clientHeight
    root.toggleAttribute('data-scroll-rtl', rtl)
    root.toggleAttribute('data-overflow-x', x)
    root.toggleAttribute('data-overflow-y', y)
    viewport.tabIndex = x || y ? 0 : -1
    for (const bar of this.#bars) bar.measure(rtl)
  }

  dispose(): void {
    if (this.#events.signal.aborted) return
    this.#events.abort()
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
      'scroll-rtl',
      'overflow-x',
      'overflow-y',
      'scrolling',
      'dragging',
      'scroll-visible',
    ]) {
      this.#root.removeAttribute('data-' + attr)
    }
    this.viewport.tabIndex = 0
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
    window.clearTimeout(this.#hideTimer)
    this.#root.toggleAttribute('data-scroll-visible', true)
    if (this.#autoHide) this.#hideTimer = window.setTimeout(() => this.#visibility(), delay)
  }

  #visibility(): void {
    this.#root.toggleAttribute(
      'data-scroll-visible',
      !this.#autoHide || !!this.#dragging || this.#root.matches(':hover, :focus-within'),
    )
  }
}
