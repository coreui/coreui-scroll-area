import { ScrollArea, type ScrollAreaOptions } from './index.js'
import { isOrientation } from './options.js'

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
  { autoHide, orientation }: Required<ScrollAreaOptions>,
) {
  if (typeof autoHide !== 'boolean' || !isOrientation(orientation)) {
    const development = (import.meta as ImportMeta & { env?: { DEV?: boolean } }).env?.DEV
    if (development || (typeof process !== 'undefined' && process.env.NODE_ENV === 'development')) {
      console.error(
        'ScrollArea expects boolean autoHide and vertical, horizontal or both for orientation.',
      )
    }
    if (typeof autoHide !== 'boolean') autoHide = true
    if (!isOrientation(orientation)) orientation = 'both'
  }
  return new ScrollArea(root, { autoHide, orientation })
}
