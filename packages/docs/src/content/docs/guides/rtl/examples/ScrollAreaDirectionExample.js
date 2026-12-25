import { ScrollArea } from '@coreui/scroll-area'
import '@coreui/scroll-area/styles.css'

const root = document.querySelector('#Direction')
new ScrollArea(root, { orientation: 'vertical', visibility: 'auto' })
