# @coreui/react-scroll-area

For React 18 or 19. Install the adapter with `@coreui/scroll-area`, which carries the shared stylesheet, in the same version.

```sh
npm install @coreui/react-scroll-area @coreui/scroll-area
```

Import the shared stylesheet once in your app.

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
- Set `visibility` to `hover` (default) to show scrollbars on hover, focus, scroll or drag, or to `scroll` for scrolling and dragging alone. `auto` keeps them visible whenever content overflows and `always` also without overflow. `autoHideDelay` adjusts the 600 ms wait before fading in hover and scroll modes.
- `onEdgeReached` fires when an edge comes within `overflowEdgeThreshold` pixels. `onEdgeLeft` fires when it moves farther away. The handler receives `top`, `bottom`, `start` or `end`. In RTL, `start` is on the right.
- Use `ariaLabel` or `ariaLabelledby` to name the focusable viewport. A reference to a heading takes precedence over a direct label.
- `onScroll` receives the original native `Event`. After mounting, use `area.current.viewport` to read or change the scroll position. Call `area.current.update()` for an immediate measurement after external CSS changes the range. Text edits and changes to `dir` are observed automatically.
- Set `scrollbarGutter` to `stable` to reserve space and `overflowEdgeThreshold` to a non-negative pixel distance for edge attributes. See the [shared styles](https://github.com/coreui/coreui-scroll-area/blob/main/packages/scroll-area/README.md#styling).
- `area.current.getScrollProgress()` returns logical fractions `{ x, y }` between 0 and 1. Use `area.current.scrollToEdge('end', 'instant')` to scroll horizontally to the end or choose `start`, `top` or `bottom`.
- Use `minThumbSize` (24 px) and `maxThumbSize` (0 for unlimited) to set length limits. Set `thumbDrag` or `trackClick` to false to turn off either interaction.

Changing options keeps the same instance and viewport. Server rendering produces native scrollable markup. The component attaches the scrollbars in the browser and disposes them on removal.

## Documentation

<https://coreui.io/scroll-area/react/docs/getting-started/introduction/>

## More from CoreUI

- [React Data Grid](https://coreui.io/data-grid/react/?src=readme-react-scroll-area-npm): 100,000+ rows with sorting, filtering, virtualization, column pinning, inline editing and CSV export. Commercial license.
- [React Scheduler](https://coreui.io/scheduler/react/?src=readme-react-scroll-area-npm): six views (day, week, month, agenda, resources and timeline) with drag & drop, RFC 5545 recurrence and DST-safe time handling. Commercial license.
- [CoreUI for React](https://coreui.io/react/docs/getting-started/introduction/): the component library. MIT, with a commercial PRO edition.
- [Input Mask](https://github.com/coreui/coreui-input-mask#readme): headless masks for phone numbers, dates, amounts and other text in a native input. MIT.

## License

[MIT](LICENSE)
