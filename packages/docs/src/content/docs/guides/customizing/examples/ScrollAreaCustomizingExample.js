import { ScrollArea } from '@coreui/scroll-area'
import '@coreui/scroll-area/styles.css'

const root = document.querySelector('#Customizing')
new ScrollArea(root, {
  orientation: 'vertical',
  overflowEdgeThreshold: 8,
  scrollbarGutter: 'stable',
  visibility: 'auto',
})
