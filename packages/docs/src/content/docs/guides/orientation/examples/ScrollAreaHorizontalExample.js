import { ScrollArea } from '@coreui/scroll-area'
import '@coreui/scroll-area/styles.css'

const root = document.querySelector('#Horizontal')
new ScrollArea(root, { orientation: 'horizontal', visibility: 'auto' })
