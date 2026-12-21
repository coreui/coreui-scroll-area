import { ScrollArea, type ScrollAreaOptions } from './index.js'
import { isGutter, isOrientation, isThreshold } from './options.js'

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
  { autoHide, orientation, overflowEdgeThreshold, scrollbarGutter }: Required<ScrollAreaOptions>,
) {
  if (
    typeof autoHide !== 'boolean' ||
    !isOrientation(orientation) ||
    !isThreshold(overflowEdgeThreshold) ||
    !isGutter(scrollbarGutter)
  ) {
    const development = (import.meta as ImportMeta & { env?: { DEV?: boolean } }).env?.DEV
    if (development || (typeof process !== 'undefined' && process.env.NODE_ENV === 'development')) {
      console.error(
        'ScrollArea expects boolean autoHide, vertical, horizontal or both for orientation, a non-negative finite overflowEdgeThreshold and overlay or stable for scrollbarGutter.',
      )
    }
    if (typeof autoHide !== 'boolean') autoHide = true
    if (!isOrientation(orientation)) orientation = 'both'
    if (!isThreshold(overflowEdgeThreshold)) overflowEdgeThreshold = 0
    if (!isGutter(scrollbarGutter)) scrollbarGutter = 'overlay'
  }
  return new ScrollArea(root, { autoHide, orientation, overflowEdgeThreshold, scrollbarGutter })
}
