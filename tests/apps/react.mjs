import { CScrollArea } from '@coreui/react-scroll-area'
import { createElement as h, createRef, StrictMode } from 'react'
import { flushSync } from 'react-dom'
import { hydrateRoot } from 'react-dom/client'

const ref = createRef()
const props = { ariaLabel: 'Activity' }

export function view() {
  return h(
    StrictMode,
    null,
    h(
      CScrollArea,
      {
        ...props,
        className: 'panel',
        style: { height: '120px' },
        ref,
        onEdgeReached: (edge) => window.edges.push('reached:' + edge),
        onEdgeLeft: (edge) => window.edges.push('left:' + edge),
        onScroll: (event) => window.events.push(event),
      },
      h('p', null, 'First'),
    ),
  )
}

export function hydrate() {
  const app = hydrateRoot(document.querySelector('app-root'), view())
  return {
    handle: () => ref.current,
    change: (options) => {
      Object.assign(props, options)
      flushSync(() => app.render(view()))
    },
    unmount: () => app.unmount(),
  }
}
