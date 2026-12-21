import { CScrollArea } from '@coreui/react-scroll-area'
import '@coreui/scroll-area/styles.css'
import { useState } from 'react'

export function ScrollAreaPlaygroundExample() {
  const [hide, setHide] = useState(false)
  const [rtl, setRtl] = useState(false)
  const [stable, setStable] = useState(false)
  const [count, setCount] = useState(8)
  return (
    <>
      <div className="d-flex flex-wrap align-items-center gap-3 mb-3">
        <label>
          <input
            className="form-check-input"
            type="checkbox"
            checked={hide}
            onChange={(event) => setHide(event.target.checked)}
          />{' '}
          Auto-hide
        </label>
        <label>
          <input
            className="form-check-input"
            type="checkbox"
            checked={stable}
            onChange={(event) => setStable(event.target.checked)}
          />{' '}
          Reserve space
        </label>
        <label>
          <input
            className="form-check-input"
            type="checkbox"
            checked={rtl}
            onChange={(event) => setRtl(event.target.checked)}
          />{' '}
          RTL
        </label>
        <button
          className="btn btn-outline-primary btn-sm"
          type="button"
          onClick={() => setCount(count + 1)}
        >
          Add item
        </button>
        <button className="btn btn-outline-primary btn-sm" type="button" onClick={() => setCount(8)}>
          Reset
        </button>
      </div>
      <CScrollArea
        ariaLabel="Queue"
        autoHide={hide}
        dir={rtl ? 'rtl' : 'ltr'}
        orientation="vertical"
        scrollbarGutter={stable ? 'stable' : 'overlay'}
        className="border rounded"
        style={{ height: '10rem' }}
      >
        <ol className="py-2 mb-0" style={{ lineHeight: '2rem' }}>
          {Array.from({ length: count }, (_, i) => (
            <li key={i}>Task {i + 1}</li>
          ))}
        </ol>
      </CScrollArea>
    </>
  )
}
