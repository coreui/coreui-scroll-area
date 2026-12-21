'use client'

import type { ScrollArea, ScrollAreaEdge, ScrollAreaOptions } from '@coreui/scroll-area'
import {
  listenToEdges,
  mountScrollArea,
  type ScrollAreaHandle,
  viewportAttributes,
} from '@coreui/scroll-area/adapters'
import {
  forwardRef,
  type HTMLAttributes,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
} from 'react'

export type { ScrollAreaEdge, ScrollAreaHandle }
export interface CScrollAreaProps
  extends
    ScrollAreaOptions,
    Omit<HTMLAttributes<HTMLDivElement>, 'onScroll' | 'dangerouslySetInnerHTML'> {
  ariaLabel?: string
  ariaLabelledby?: string
  onEdgeLeft?: (edge: ScrollAreaEdge) => void
  onEdgeReached?: (edge: ScrollAreaEdge) => void
  onScroll?: (event: Event) => void
}

const useClientLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect

export const CScrollArea = forwardRef<ScrollAreaHandle, CScrollAreaProps>(
  (
    {
      'aria-label': label,
      'aria-labelledby': labelledby,
      ariaLabel = label,
      ariaLabelledby = labelledby,
      autoHide = true,
      autoHideDelay = 600,
      children,
      className,
      maxThumbSize = 0,
      minThumbSize = 24,
      onEdgeLeft,
      onEdgeReached,
      onScroll,
      orientation = 'both',
      overflowEdgeThreshold = 0,
      scrollbarGutter = 'overlay',
      thumbDrag = true,
      trackClick = true,
      visibility,
      ...attrs
    },
    ref,
  ) => {
    const root = useRef<HTMLDivElement>(null)
    const area = useRef<ScrollArea | null>(null)

    useClientLayoutEffect(() => {
      area.current = mountScrollArea(
        root.current!,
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
        },
        area.current,
      )
    }, [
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
    ])

    useClientLayoutEffect(
      () => () => {
        area.current?.dispose()
        area.current = null
      },
      [],
    )

    useClientLayoutEffect(
      () => listenToEdges(root.current!, onEdgeReached, onEdgeLeft),
      [onEdgeReached, onEdgeLeft],
    )

    useImperativeHandle(
      ref,
      () => ({
        viewport: area.current!.viewport,
        getScrollProgress: () => area.current?.getScrollProgress() ?? { x: 0, y: 0 },
        scrollToEdge: (edge: ScrollAreaEdge, behavior?: ScrollBehavior) =>
          area.current?.scrollToEdge(edge, behavior),
        update: () => area.current?.update(),
      }),
      [],
    )

    return (
      <div {...attrs} className={className ? `scroll-area ${className}` : 'scroll-area'} ref={root}>
        <div
          {...viewportAttributes(ariaLabel, ariaLabelledby)}
          className="scroll-area-viewport"
          onScroll={(event) => onScroll?.(event.nativeEvent)}
          tabIndex={0}
        >
          <div className="scroll-area-content">{children}</div>
        </div>
      </div>
    )
  },
)

CScrollArea.displayName = 'CScrollArea'
