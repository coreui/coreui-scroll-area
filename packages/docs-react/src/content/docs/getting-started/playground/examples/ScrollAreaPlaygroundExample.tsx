import { CScrollArea } from '@coreui/react-scroll-area'
import '@coreui/scroll-area/styles.css'
import { useState } from 'react'

export function ScrollAreaPlaygroundExample() {
  const [visibility, setVisibility] = useState<'hover' | 'scroll' | 'auto' | 'always'>('hover')
  const [delay, setDelay] = useState(600)
  const [rtl, setRtl] = useState(false)
  const [stable, setStable] = useState(false)
  const [count, setCount] = useState(8)
  return (
    <>
      <div className="d-flex flex-wrap align-items-center gap-3 mb-3">
        <label>
          Visibility
          <select
            className="form-select form-select-sm"
            value={visibility}
            onChange={(event) => setVisibility(event.target.value as typeof visibility)}
          >
            <option value="hover">hover</option>
            <option value="scroll">scroll</option>
            <option value="auto">auto</option>
            <option value="always">always</option>
          </select>
        </label>
        <label>
          Hide delay
          <select
            className="form-select form-select-sm"
            value={delay}
            onChange={(event) => setDelay(Number(event.target.value))}
          >
            <option value="0">0 ms</option>
            <option value="300">300 ms</option>
            <option value="600">600 ms</option>
            <option value="1200">1200 ms</option>
          </select>
        </label>
        <button type="button" className="btn btn-outline-primary btn-sm" onClick={() => setCount(2)}>
          Short list
        </button>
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
        visibility={visibility}
        autoHideDelay={delay}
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
