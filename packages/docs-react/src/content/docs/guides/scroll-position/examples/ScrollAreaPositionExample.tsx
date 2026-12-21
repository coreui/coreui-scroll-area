import { CScrollArea, type ScrollAreaHandle } from '@coreui/react-scroll-area'
import '@coreui/scroll-area/styles.css'
import { useRef, useState } from 'react'
export function ScrollAreaPositionExample() {
  const area = useRef<ScrollAreaHandle>(null)
  const [count, setCount] = useState(10)
  const [offset, setOffset] = useState(0)
  const [progress, setProgress] = useState(0)
  function measure() {
    const handle = area.current!
    setOffset(Math.round(handle.viewport.scrollTop))
    setProgress(Math.round(handle.getScrollProgress().y * 100))
  }
  return (
    <>
      <CScrollArea
        ref={area}
        ariaLabel="History"
        orientation="vertical"
        className="border rounded"
        style={{ height: '8rem' }}
        onEdgeReached={(edge) => {
          if (edge === 'bottom') setCount((previous) => Math.min(previous + 10, 50))
        }}
        onScroll={measure}
        onEdgeLeft={measure}
      >
        <ul className="mb-0">
          {Array.from({ length: count }, (_, i) => (
            <li key={i}>Version {50 - i}</li>
          ))}
        </ul>
      </CScrollArea>
      <button
        className="btn btn-primary btn-sm mt-2"
        type="button"
        onClick={() => area.current?.scrollToEdge('top')}
      >
        Back to top
      </button>
      <button
        type="button"
        className="btn btn-outline-primary btn-sm ms-2 mt-2"
        onClick={() => area.current?.scrollToEdge('bottom')}
      >
        Go to bottom
      </button>
      <span className="ms-2">{progress}%</span>
      <span className="ms-2">{offset} px</span>
      <span className="ms-2" role="status">
        {count} of 50
      </span>
    </>
  )
}
