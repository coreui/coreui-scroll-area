import type { ScrollAreaOptions } from './index.js'

export function isOrientation(value: unknown): value is NonNullable<ScrollAreaOptions['orientation']> {
  return value === 'both' || value === 'vertical' || value === 'horizontal'
}

export function isThreshold(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0
}

export function isGutter(value: unknown): value is NonNullable<ScrollAreaOptions['scrollbarGutter']> {
  return value === 'overlay' || value === 'stable'
}

export function isVisibility(value: unknown): value is NonNullable<ScrollAreaOptions['visibility']> {
  return value === 'hover' || value === 'scroll' || value === 'auto' || value === 'always'
}

export function isDelay(value: unknown): value is number {
  return isThreshold(value) && value <= 2147483647
}

export type ResolvedOptions = Required<Omit<ScrollAreaOptions, 'autoHide'>>

export function validLimits(min: number, max: number): boolean {
  return isThreshold(min) && isThreshold(max) && (max === 0 || min <= max)
}

function numeric(value: string | undefined, fallback: number): number {
  return value === undefined ? fallback : Number(value.trim() || NaN)
}

function flag(value: string | undefined, name: string): boolean {
  if (value === undefined || value === 'true') return true
  if (value === 'false') return false
  throw new TypeError(name + ' must be true or false')
}

export function readOptions(data: DOMStringMap, options: ScrollAreaOptions): ResolvedOptions {
  const {
    autoHide = flag(data.coreuiAutoHide, 'data-coreui-auto-hide'),
    autoHideDelay = numeric(data.coreuiAutoHideDelay, 600),
    maxThumbSize = numeric(data.coreuiMaxThumbSize, 0),
    minThumbSize = numeric(data.coreuiMinThumbSize, 24),
    orientation = data.coreuiOrientation ?? 'both',
    overflowEdgeThreshold = numeric(data.coreuiOverflowEdgeThreshold, 0),
    scrollbarGutter = data.coreuiScrollbarGutter ?? 'overlay',
    thumbDrag = flag(data.coreuiThumbDrag, 'data-coreui-thumb-drag'),
    trackClick = flag(data.coreuiTrackClick, 'data-coreui-track-click'),
    visibility = (options.autoHide === undefined ? data.coreuiVisibility : undefined) ??
      (autoHide ? 'hover' : 'auto'),
  } = options
  if (!isVisibility(visibility)) throw new TypeError('visibility must be hover, scroll, auto or always')
  if (!isDelay(autoHideDelay)) throw new TypeError('autoHideDelay must be between 0 and 2147483647 ms')
  if (!isThreshold(overflowEdgeThreshold))
    throw new TypeError('overflowEdgeThreshold must be a non-negative finite number')
  if (!isGutter(scrollbarGutter)) throw new TypeError('scrollbarGutter must be overlay or stable')
  if (typeof autoHide !== 'boolean') throw new TypeError('autoHide must be a boolean')
  if (!isOrientation(orientation))
    throw new TypeError('orientation must be vertical, horizontal or both')
  if (!validLimits(minThumbSize, maxThumbSize))
    throw new TypeError('Invalid minThumbSize or maxThumbSize')
  if (typeof thumbDrag !== 'boolean' || typeof trackClick !== 'boolean')
    throw new TypeError('thumbDrag and trackClick must be booleans')
  return {
    autoHideDelay,
    maxThumbSize,
    minThumbSize,
    orientation,
    overflowEdgeThreshold,
    scrollbarGutter,
    thumbDrag,
    trackClick,
    visibility,
  }
}
