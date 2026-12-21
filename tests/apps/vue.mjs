import { CScrollArea } from '@coreui/vue-scroll-area'
import { createSSRApp, h, nextTick, reactive, ref } from 'vue'

const area = ref()
const props = reactive({ ariaLabel: 'Activity' })

export function view() {
  return createSSRApp({
    render: () =>
      h(
        CScrollArea,
        {
          'aria-label': props.ariaLabel,
          'aria-labelledby': props.ariaLabelledby,
          autoHide: props.autoHide,
          autoHideDelay: props.autoHideDelay,
          maxThumbSize: props.maxThumbSize,
          minThumbSize: props.minThumbSize,
          thumbDrag: props.thumbDrag,
          trackClick: props.trackClick,
          visibility: props.visibility,
          orientation: props.orientation,
          overflowEdgeThreshold: props.overflowEdgeThreshold,
          scrollbarGutter: props.scrollbarGutter,
          class: 'panel',
          style: { height: '120px' },
          ref: area,
          onEdgeReached: (edge) => window.edges.push('reached:' + edge),
          onEdgeLeft: (edge) => window.edges.push('left:' + edge),
          onScroll: (event) => window.events.push(event),
        },
        () => h('p', null, 'First'),
      ),
  })
}

export function hydrate() {
  const app = view()
  app.mount('app-root')
  return {
    handle: () => area.value,
    change: (options) => {
      Object.assign(props, options)
      return nextTick()
    },
    unmount: () => app.unmount(),
  }
}
