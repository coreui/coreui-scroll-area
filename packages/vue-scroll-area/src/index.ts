import type { ScrollArea, ScrollAreaEdge, ScrollAreaOptions } from '@coreui/scroll-area'
import {
  listenToEdges,
  mountScrollArea,
  type ScrollAreaHandle,
  viewportAttributes,
} from '@coreui/scroll-area/adapters'
import { computed, defineComponent, h, onMounted, type PropType, useTemplateRef, watch } from 'vue'

export type { ScrollAreaEdge, ScrollAreaHandle }
export const CScrollArea = defineComponent({
  name: 'CScrollArea',
  props: {
    ariaLabel: String,
    ariaLabelledby: String,
    autoHide: { type: Boolean, default: true },
    autoHideDelay: { type: Number, default: 600 },
    orientation: {
      type: String as PropType<NonNullable<ScrollAreaOptions['orientation']>>,
      default: 'both',
    },
    overflowEdgeThreshold: { type: Number, default: 0 },
    scrollbarGutter: {
      type: String as PropType<NonNullable<ScrollAreaOptions['scrollbarGutter']>>,
      default: 'overlay',
    },
    visibility: String as PropType<NonNullable<ScrollAreaOptions['visibility']>>,
  },
  emits: {
    edgeLeft: (_edge: ScrollAreaEdge) => true,
    edgeReached: (_edge: ScrollAreaEdge) => true,
    scroll: (_event: Event) => true,
  },
  expose: ['viewport', 'update'],
  setup(props, { emit }) {
    const root = useTemplateRef<HTMLDivElement>('root')
    const viewport = useTemplateRef<HTMLDivElement>('element')
    let area: ScrollArea | undefined

    onMounted(() => {
      watch(
        () =>
          [
            props.autoHide,
            props.autoHideDelay,
            props.orientation,
            props.overflowEdgeThreshold,
            props.scrollbarGutter,
            props.visibility,
          ] as const,
        (
          [autoHide, autoHideDelay, orientation, overflowEdgeThreshold, scrollbarGutter, visibility],
          _previous,
          onCleanup,
        ) => {
          const instance = mountScrollArea(root.value!, {
            autoHide,
            autoHideDelay,
            orientation,
            overflowEdgeThreshold,
            scrollbarGutter,
            visibility,
          })
          area = instance
          const stop = listenToEdges(
            root.value!,
            (edge) => emit('edgeReached', edge),
            (edge) => emit('edgeLeft', edge),
          )
          onCleanup(() => {
            stop()
            instance.dispose()
          })
        },
        { immediate: true, flush: 'post' },
      )
    })

    return {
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
