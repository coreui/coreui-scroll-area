import { ScrollArea, type ScrollAreaEdge, type ScrollAreaOptions } from './index.js'
import { isDelay, isGutter, isOrientation, isThreshold, isVisibility } from './options.js'

export type ScrollAreaHandle = Pick<ScrollArea, 'viewport' | 'update'>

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
    orientation,
    overflowEdgeThreshold,
    scrollbarGutter,
    visibility,
  }: Required<Omit<ScrollAreaOptions, 'visibility'>> & { visibility: ScrollAreaOptions['visibility'] },
) {
  if (
    typeof autoHide !== 'boolean' ||
    !isDelay(autoHideDelay) ||
    (visibility !== undefined && !isVisibility(visibility)) ||
    !isOrientation(orientation) ||
    !isThreshold(overflowEdgeThreshold) ||
    !isGutter(scrollbarGutter)
  ) {
    const development = (import.meta as ImportMeta & { env?: { DEV?: boolean } }).env?.DEV
    if (development || (typeof process !== 'undefined' && process.env.NODE_ENV === 'development')) {
      console.error(
        'ScrollArea expects boolean autoHide, autoHideDelay from 0 to 2147483647 ms, hover, scroll, auto or always for visibility, vertical, horizontal or both for orientation, a non-negative finite overflowEdgeThreshold and overlay or stable for scrollbarGutter.',
      )
    }
    if (typeof autoHide !== 'boolean') autoHide = true
    if (!isDelay(autoHideDelay)) autoHideDelay = 600
    if (!isVisibility(visibility)) visibility = undefined
    if (!isOrientation(orientation)) orientation = 'both'
    if (!isThreshold(overflowEdgeThreshold)) overflowEdgeThreshold = 0
    if (!isGutter(scrollbarGutter)) scrollbarGutter = 'overlay'
  }
  return new ScrollArea(root, {
    autoHide,
    autoHideDelay,
    orientation,
    overflowEdgeThreshold,
    scrollbarGutter,
    visibility: visibility ?? (autoHide ? 'hover' : 'auto'),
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
