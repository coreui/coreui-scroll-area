import type { ScrollArea, ScrollAreaEdge, ScrollAreaOptions } from '@coreui/scroll-area'
import {
  listenToEdges,
  mountScrollArea,
  type ScrollAreaHandle,
  viewportAttributes,
} from '@coreui/scroll-area/adapters'
import {
  computed,
  defineComponent,
  h,
  onBeforeUnmount,
  onMounted,
  type PropType,
  useTemplateRef,
  watch,
} from 'vue'

export type { ScrollAreaEdge, ScrollAreaHandle }
export const CScrollArea = defineComponent({
  name: 'CScrollArea',
  props: {
    ariaLabel: String,
    ariaLabelledby: String,
    autoHide: { type: Boolean, default: true },
    autoHideDelay: { type: Number, default: 600 },
    maxThumbSize: { type: Number, default: 0 },
    minThumbSize: { type: Number, default: 24 },
    orientation: {
      type: String as PropType<NonNullable<ScrollAreaOptions['orientation']>>,
      default: 'both',
    },
    overflowEdgeThreshold: { type: Number, default: 0 },
    scrollbarGutter: {
      type: String as PropType<NonNullable<ScrollAreaOptions['scrollbarGutter']>>,
      default: 'overlay',
    },
    thumbDrag: { type: Boolean, default: true },
    trackClick: { type: Boolean, default: true },
    visibility: String as PropType<NonNullable<ScrollAreaOptions['visibility']>>,
  },
  emits: {
    edgeLeft: (_edge: ScrollAreaEdge) => true,
    edgeReached: (_edge: ScrollAreaEdge) => true,
    scroll: (_event: Event) => true,
  },
  expose: ['viewport', 'update', 'getScrollProgress', 'scrollToEdge'],
  setup(props, { emit }) {
    const root = useTemplateRef<HTMLDivElement>('root')
    const viewport = useTemplateRef<HTMLDivElement>('element')
    let area: ScrollArea | undefined

    let stop: (() => void) | undefined
    onMounted(() => {
      watch(
        () => ({
          autoHide: props.autoHide,
          autoHideDelay: props.autoHideDelay,
          maxThumbSize: props.maxThumbSize,
          minThumbSize: props.minThumbSize,
          orientation: props.orientation,
          overflowEdgeThreshold: props.overflowEdgeThreshold,
          scrollbarGutter: props.scrollbarGutter,
          thumbDrag: props.thumbDrag,
          trackClick: props.trackClick,
          visibility: props.visibility,
        }),
        (options) => {
          area = mountScrollArea(root.value!, options, area)
        },
        { immediate: true, flush: 'post' },
      )
      stop = listenToEdges(
        root.value!,
        (edge) => emit('edgeReached', edge),
        (edge) => emit('edgeLeft', edge),
      )
    })
    onBeforeUnmount(() => {
      stop?.()
      area?.dispose()
    })

    return {
      getScrollProgress: () => area?.getScrollProgress() ?? { x: 0, y: 0 },
      scrollToEdge: (edge: ScrollAreaEdge, behavior?: ScrollBehavior) =>
        area?.scrollToEdge(edge, behavior),
      viewport: computed(() => viewport.value!),
      update: () => area?.update(),
    }
  },
  render() {
    return h('div', { class: 'scroll-area', ref: 'root' }, [
      h(
        'div',
        {
          ...viewportAttributes(this.ariaLabel, this.ariaLabelledby),
          class: 'scroll-area-viewport',
          onScroll: (event: Event) => this.$emit('scroll', event),
          ref: 'element',
          tabindex: 0,
        },
        [h('div', { class: 'scroll-area-content' }, this.$slots.default?.())],
      ),
    ])
  },
})
