import { CScrollArea, type ScrollAreaHandle } from '@coreui/react-scroll-area'
import '@coreui/scroll-area/styles.css'
import { useRef, useState } from 'react'
export function ScrollAreaPositionExample() {
  const area = useRef<ScrollAreaHandle>(null)
  const [offset, setOffset] = useState(0)
  return (
    <>
      <CScrollArea
        ref={area}
        ariaLabel="History"
        orientation="vertical"
        className="border rounded"
        style={{ height: '8rem' }}
        onScroll={() => setOffset(Math.round(area.current!.viewport.scrollTop))}
      >
        <ul className="mb-0">
          {Array.from({ length: 10 }, (_, i) => (
            <li key={i}>Version {10 - i}</li>
          ))}
        </ul>
      </CScrollArea>
      <button
        className="btn btn-primary btn-sm mt-2"
        type="button"
        onClick={() => area.current?.viewport.scrollTo({ top: 0 })}
      >
        Back to top
      </button>
      <span className="ms-2">{offset} px</span>
    </>
  )
}
