# @coreui/react-scroll-area

For React 18 or 19. Install the matching `@coreui/scroll-area` package alongside this adapter. Import the shared stylesheet once in your app.

```tsx
'use client'

import { CScrollArea, type ScrollAreaHandle } from '@coreui/react-scroll-area'
import '@coreui/scroll-area/styles.css'
import { useRef } from 'react'

export function Activity({ items }: { items: string[] }) {
  const area = useRef<ScrollAreaHandle>(null)

  return (
    <>
      <button onClick={() => area.current?.viewport.scrollTo({ top: 0 })}>Back to top</button>
      <CScrollArea ref={area} ariaLabel="Activity" orientation="vertical" style={{ height: '16rem' }}
        onScroll={(event) => console.log(event.timeStamp)}>
        <ul>{items.map((item) => <li key={item}>{item}</li>)}</ul>
      </CScrollArea>
    </>
  )
}
```

## Options and access

- Set a height or constrain the root in a flex or grid layout. Classes and styles apply to the root.
- `orientation` defaults to `both`. Use `vertical` or `horizontal` only if the content fits along the other axis.
- Scrollbars appear on hover, focus, scroll or drag. Use `autoHide={false}` to keep them visible whenever content overflows.
- Use `ariaLabel` or `ariaLabelledby` to name the focusable viewport. A reference to a heading takes precedence over a direct label.
- `onScroll` receives the original native `Event`. After mounting, use `area.current.viewport` to read or change the scroll position. Call `area.current.update()` for an immediate measurement after external CSS changes the range. Text edits and changes to `dir` are observed automatically.
- Set `scrollbarGutter` to `stable` to reserve space and `overflowEdgeThreshold` to a non-negative pixel distance for edge attributes. See the [shared styles](../scroll-area/README.md#styling).

Changing options keeps the same viewport. Server rendering produces native scrollable markup. The component attaches the scrollbars in the browser and disposes them on removal.
