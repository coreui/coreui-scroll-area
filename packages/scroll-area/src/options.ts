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
