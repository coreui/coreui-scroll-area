import type { ScrollAreaOptions } from './index.js'

export function isOrientation(value: unknown): value is NonNullable<ScrollAreaOptions['orientation']> {
  return value === 'both' || value === 'vertical' || value === 'horizontal'
}
