import { ScrollArea } from '@coreui/scroll-area'
import '@coreui/scroll-area/styles.css'

const root = document.querySelector('#Horizontal')
new ScrollArea(root, { autoHide: false, orientation: 'horizontal' })
