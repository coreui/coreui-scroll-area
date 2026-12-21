import type { ScrollAreaEdge } from './index.js'
import type { ResolvedOptions } from './options.js'

export interface EdgeChange {
  edge: ScrollAreaEdge
  reached: boolean
}

interface Gesture {
  id: number
  start: number
  offset: number
  mode: 'thumb' | 'touch' | 'page'
  moved: boolean
  x: number
  y: number
}

export class Scrollbar {
  readonly track: HTMLDivElement
  readonly #thumb: HTMLDivElement
  readonly #viewport: HTMLElement
  readonly #horizontal: boolean
  readonly #root: HTMLElement
  readonly #options: ResolvedOptions
  readonly #startEdge: string
  readonly #endEdge: string
  readonly #capture: (bar: Scrollbar, active: boolean) => boolean
  readonly #pan: (dx: number, dy: number, unit?: number) => boolean
  #atStart: boolean | undefined
  #atEnd: boolean | undefined
  #gesture: Gesture | undefined
  #rtl = false
  #range = 0
  #travel = 0
  #length = 0

  constructor(
    viewport: HTMLElement,
    axis: 'horizontal' | 'vertical',
    options: ResolvedOptions,
    signal: AbortSignal,
    capture: (bar: Scrollbar, active: boolean) => boolean,
    pan: (dx: number, dy: number, unit?: number) => boolean,
  ) {
    this.#viewport = viewport
    this.#root = viewport.parentElement!
    this.#options = options
    const prefix = axis === 'horizontal' ? 'overflow-x-' : 'overflow-y-'
    this.#startEdge = prefix + 'start'
    this.#endEdge = prefix + 'end'
    this.#horizontal = axis === 'horizontal'
    this.#capture = capture
    this.#pan = pan
    const track = viewport.ownerDocument.createElement('div')
    track.className = 'scroll-area-scrollbar'
    track.dataset.orientation = axis
    track.setAttribute('aria-hidden', 'true')
    this.track = track
    this.#thumb = viewport.ownerDocument.createElement('div')
    this.#thumb.className = 'scroll-area-thumb'
    track.append(this.#thumb)

    track.addEventListener('wheel', (event) => this.#wheel(event), { passive: false, signal })
    track.addEventListener('pointerdown', (event) => this.#start(event), { signal })
    track.addEventListener('pointermove', (event) => this.#move(event), { signal })
    track.addEventListener('pointerup', (event) => this.#end(event), { signal })
    for (const name of ['pointercancel', 'lostpointercapture'] as const) {
      track.addEventListener(
        name,
        (event) => {
          if (event.pointerId === this.#gesture?.id) this.stop()
        },
        { signal },
      )
    }
  }

  get axis(): 'x' | 'y' {
    return this.#horizontal ? 'x' : 'y'
  }

  get progress(): number {
    const range = this.#currentRange
    const rtl = this.#horizontal && getComputedStyle(this.#viewport).direction === 'rtl'
    return range ? this.#logicalOffset(range, rtl) / range : 0
  }

  get rangeChanged(): boolean {
    return this.#range !== this.#currentRange
  }

  measure(rtl: boolean, changes: EdgeChange[] | undefined, reset: boolean): void {
    if (reset) {
      this.#atStart = undefined
      this.#atEnd = undefined
    }
    const size = this.#size
    const length = this.#horizontal ? this.track.clientWidth : this.track.clientHeight
    this.#rtl = rtl && this.#horizontal
    this.#range = this.#currentRange
    this.#length = length
    if (!length || !size || !this.#range) {
      this.#travel = 0
      this.stop()
      if (this.#options.visibility === 'always') {
        this.#thumb.style[this.#horizontal ? 'width' : 'height'] = '100%'
        this.#thumb.style.transform = ''
      }
      this.position(changes)
      return
    }
    const { minThumbSize, maxThumbSize } = this.#options
    const thumb = Math.min(
      maxThumbSize || length,
      Math.max(Math.min(minThumbSize, length / 2), (length * size) / (this.#range + size)),
    )
    this.#travel = length - thumb
    this.#thumb.style[this.#horizontal ? 'width' : 'height'] = thumb + 'px'
    this.position(changes)
  }

  position(changes?: EdgeChange[]): void {
    const start = this.#logicalOffset(this.#range, this.#rtl)
    const position = this.#rtl ? this.#range - start : start
    const atStart = this.#edge(this.#startEdge, start)
    const atEnd = this.#edge(this.#endEdge, this.#range - start)
    if (changes) {
      if (this.#range && this.#atStart !== undefined && atStart !== this.#atStart) {
        changes.push({ edge: this.#horizontal ? 'start' : 'top', reached: atStart })
      }
      if (this.#range && this.#atEnd !== undefined && atEnd !== this.#atEnd) {
        changes.push({ edge: this.#horizontal ? 'end' : 'bottom', reached: atEnd })
      }
      this.#atStart = this.#range ? atStart : undefined
      this.#atEnd = this.#range ? atEnd : undefined
    }
    if (!this.#travel) return
    const offset = (position / this.#range) * this.#travel
    this.#thumb.style.transform = (this.#horizontal ? 'translateX(' : 'translateY(') + offset + 'px)'
  }

  dispose(): void {
    this.stop()
    this.track.remove()
    for (const edge of [this.#startEdge, this.#endEdge]) {
      this.#root.removeAttribute('data-' + edge)
      this.#root.style.removeProperty('--cui-scroll-area-' + edge)
    }
  }

  #edge(edge: string, distance: number): boolean {
    const reached = distance <= this.#options.overflowEdgeThreshold
    this.#root.toggleAttribute('data-' + edge, !reached)
    this.#root.style.setProperty('--cui-scroll-area-' + edge, distance + 'px')
    return reached
  }

  get #currentRange(): number {
    const size = this.#size
    const total = this.#horizontal ? this.#viewport.scrollWidth : this.#viewport.scrollHeight
    return size ? Math.max(0, total - size) : 0
  }

  get #size(): number {
    return this.#horizontal ? this.#viewport.clientWidth : this.#viewport.clientHeight
  }

  #logicalOffset(range: number, rtl: boolean): number {
    const value = this.#horizontal ? this.#viewport.scrollLeft : this.#viewport.scrollTop
    const offset = Math.max(0, rtl ? -value : value)
    return offset > 0 && range - offset <= 1 ? range : offset
  }

  get #offset(): number {
    const start = this.#logicalOffset(this.#range, this.#rtl)
    return this.#rtl ? this.#range - start : start
  }

  #scroll(offset: number): void {
    const value = Math.max(0, Math.min(this.#range, offset))
    const coords = this.#horizontal ? { left: this.#rtl ? value - this.#range : value } : { top: value }
    this.#viewport.scrollTo({ ...coords, behavior: 'instant' })
    this.position()
  }

  pan(dx: number, dy: number, unit: number): boolean {
    let delta = this.#horizontal ? dx : dy
    if (
      !delta ||
      !this.#travel ||
      (delta < 0 && this.#offset <= 0) ||
      (delta > 0 && this.#offset >= this.#range)
    )
      return false
    if (unit === 1) delta *= parseFloat(getComputedStyle(this.#viewport).lineHeight) || 16
    if (unit === 2) delta *= this.#size
    this.#scroll(this.#offset + delta)
    return true
  }

  #wheel(event: WheelEvent): void {
    if (event.ctrlKey || event.defaultPrevented) return
    const { deltaMode, deltaX, deltaY } = event
    const shift = event.shiftKey && !deltaX
    if (this.#pan(shift ? deltaY : deltaX, shift ? 0 : deltaY, deltaMode)) event.preventDefault()
  }

  #point(event: PointerEvent): number {
    const rect = this.track.getBoundingClientRect()
    return this.#horizontal
      ? ((event.clientX - rect.left) * this.#length) / rect.width
      : ((event.clientY - rect.top) * this.#length) / rect.height
  }

  #start(event: PointerEvent): void {
    if (!event.isPrimary || event.button !== 0 || !this.#travel) return
    const start = this.#point(event)
    const thumbStart = (this.#offset / this.#range) * this.#travel
    const onThumb = start >= thumbStart && start <= thumbStart + this.#length - this.#travel
    const mode = onThumb ? 'thumb' : event.pointerType === 'touch' ? 'touch' : 'page'
    if (mode === 'thumb' && !this.#options.thumbDrag) return
    if (mode === 'page' && !this.#options.trackClick) return
    if (!this.#capture(this, true)) return
    event.preventDefault()
    this.track.setPointerCapture(event.pointerId)
    this.#gesture = {
      id: event.pointerId,
      start,
      offset: this.#offset,
      mode,
      moved: false,
      x: event.clientX,
      y: event.clientY,
    }
  }

  #move(event: PointerEvent): void {
    const gesture = this.#gesture
    if (!gesture || event.pointerId !== gesture.id || gesture.mode === 'page') return
    if (gesture.mode === 'touch') {
      const dx = gesture.x - event.clientX
      const dy = gesture.y - event.clientY
      if (!gesture.moved && Math.hypot(dx, dy) < 4) return
      gesture.moved = true
      gesture.x = event.clientX
      gesture.y = event.clientY
      this.#pan(dx, dy)
      return
    }
    const delta = this.#point(event) - gesture.start
    this.#scroll(gesture.offset + (delta * this.#range) / this.#travel)
  }

  #end(event: PointerEvent): void {
    const gesture = this.#gesture
    if (!gesture || event.pointerId !== gesture.id) return
    if (this.#options.trackClick && gesture.mode !== 'thumb' && !gesture.moved) {
      const before = gesture.start < (this.#offset / this.#range) * this.#travel
      this.#scroll(this.#offset + (before ? -this.#size : this.#size))
    }
    this.stop()
  }

  stop(mode?: 'thumb' | 'page'): void {
    const gesture = this.#gesture
    if (!gesture || (mode && gesture.mode !== mode)) return
    this.#gesture = undefined
    if (this.track.hasPointerCapture(gesture.id)) this.track.releasePointerCapture(gesture.id)
    this.#capture(this, false)
  }
}
