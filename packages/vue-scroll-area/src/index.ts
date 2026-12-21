import type { ScrollArea, ScrollAreaOptions } from '@coreui/scroll-area'
import { mountScrollArea, type ScrollAreaHandle, viewportAttributes } from '@coreui/scroll-area/adapters'
import { computed, defineComponent, h, onMounted, type PropType, useTemplateRef, watch } from 'vue'

export type { ScrollAreaHandle }
export const CScrollArea = defineComponent({
  name: 'CScrollArea',
  props: {
    ariaLabel: String,
    ariaLabelledby: String,
    autoHide: { type: Boolean, default: true },
    orientation: {
      type: String as PropType<NonNullable<ScrollAreaOptions['orientation']>>,
      default: 'both',
    },
    overflowEdgeThreshold: { type: Number, default: 0 },
    scrollbarGutter: {
      type: String as PropType<NonNullable<ScrollAreaOptions['scrollbarGutter']>>,
      default: 'overlay',
    },
  },
  emits: { scroll: (_event: Event) => true },
  expose: ['viewport', 'update'],
  setup(props) {
    const root = useTemplateRef<HTMLDivElement>('root')
    const viewport = useTemplateRef<HTMLDivElement>('element')
    let area: ScrollArea | undefined

    onMounted(() => {
      watch(
        () =>
          [
            props.autoHide,
            props.orientation,
            props.overflowEdgeThreshold,
            props.scrollbarGutter,
          ] as const,
        ([autoHide, orientation, overflowEdgeThreshold, scrollbarGutter], _previous, onCleanup) => {
          const instance = mountScrollArea(root.value!, {
            autoHide,
            orientation,
            overflowEdgeThreshold,
            scrollbarGutter,
          })
          area = instance
          onCleanup(() => instance.dispose())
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
