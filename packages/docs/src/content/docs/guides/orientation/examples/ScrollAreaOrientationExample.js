import { ScrollArea } from '@coreui/scroll-area'
import '@coreui/scroll-area/styles.css'

const root = document.querySelector('#Orientation')
new ScrollArea(root, { autoHide: false, orientation: 'both' })
