import { ScrollArea, type ScrollAreaEdge, type ScrollAreaOptions } from './index.js'
import { isDelay, isGutter, isOrientation, isThreshold, isVisibility, validLimits } from './options.js'

export type ScrollAreaHandle = Pick<
  ScrollArea,
  'viewport' | 'update' | 'getScrollProgress' | 'scrollToEdge'
>

declare const process: { env: { NODE_ENV?: string } }

export function viewportAttributes(label?: string, labelledby?: string) {
  const reference = labelledby?.trim()
  const name = label?.trim()
  return {
    'aria-label': reference ? undefined : name || undefined,
    'aria-labelledby': reference || undefined,
    role: reference || name ? 'group' : undefined,
  }
}

export function mountScrollArea(
  root: HTMLElement,
  {
    autoHide,
    autoHideDelay,
    maxThumbSize,
    minThumbSize,
    orientation,
    overflowEdgeThreshold,
    scrollbarGutter,
    thumbDrag,
    trackClick,
    visibility,
  }: Required<Omit<ScrollAreaOptions, 'visibility'>> & { visibility: ScrollAreaOptions['visibility'] },
  current?: ScrollArea | null,
) {
  if (
    typeof autoHide !== 'boolean' ||
    !isDelay(autoHideDelay) ||
    !validLimits(minThumbSize, maxThumbSize) ||
    typeof thumbDrag !== 'boolean' ||
    typeof trackClick !== 'boolean' ||
    (visibility !== undefined && !isVisibility(visibility)) ||
    !isOrientation(orientation) ||
    !isThreshold(overflowEdgeThreshold) ||
    !isGutter(scrollbarGutter)
  ) {
    const development = (import.meta as ImportMeta & { env?: { DEV?: boolean } }).env?.DEV
    if (development || (typeof process !== 'undefined' && process.env.NODE_ENV === 'development')) {
      console.error(
        'ScrollArea expects boolean autoHide, autoHideDelay from 0 to 2147483647 ms, hover, scroll, auto or always for visibility, vertical, horizontal or both for orientation, a non-negative finite overflowEdgeThreshold and overlay or stable for scrollbarGutter, valid minThumbSize and maxThumbSize, and boolean thumbDrag and trackClick.',
      )
    }
    if (typeof autoHide !== 'boolean') autoHide = true
    if (!validLimits(minThumbSize, maxThumbSize)) {
      minThumbSize = 24
      maxThumbSize = 0
    }
    if (typeof thumbDrag !== 'boolean') thumbDrag = true
    if (typeof trackClick !== 'boolean') trackClick = true
    if (!isDelay(autoHideDelay)) autoHideDelay = 600
    if (!isVisibility(visibility)) visibility = undefined
    if (!isOrientation(orientation)) orientation = 'both'
    if (!isThreshold(overflowEdgeThreshold)) overflowEdgeThreshold = 0
    if (!isGutter(scrollbarGutter)) scrollbarGutter = 'overlay'
  }
  const mode = visibility ?? (autoHide ? 'hover' : 'auto')
  if (current) {
    current.setOrientation(orientation)
    current.setScrollbarGutter(scrollbarGutter)
    current.setOverflowEdgeThreshold(overflowEdgeThreshold)
    current.setThumbSizeLimits(minThumbSize, maxThumbSize)
    current.setVisibility(mode)
    current.setAutoHideDelay(autoHideDelay)
    if (thumbDrag) current.enableThumbDrag()
    else current.disableThumbDrag()
    if (trackClick) current.enableTrackClick()
    else current.disableTrackClick()
    return current
  }
  return new ScrollArea(root, {
    autoHide,
    autoHideDelay,
    maxThumbSize,
    minThumbSize,
    orientation,
    overflowEdgeThreshold,
    scrollbarGutter,
    thumbDrag,
    trackClick,
    visibility: mode,
  })
}

export function listenToEdges(
  root: HTMLElement,
  onEdgeReached?: (edge: ScrollAreaEdge) => void,
  onEdgeLeft?: (edge: ScrollAreaEdge) => void,
) {
  const events = new AbortController()
  for (const [name, callback] of [
    ['edgeReached', onEdgeReached],
    ['edgeLeft', onEdgeLeft],
  ] as const) {
    if (callback)
      root.addEventListener(
        name + '.coreui.scroll-area',
        (event) => {
          callback((event as CustomEvent<{ edge: ScrollAreaEdge }>).detail.edge)
        },
        { signal: events.signal },
      )
  }
  return () => events.abort()
}
