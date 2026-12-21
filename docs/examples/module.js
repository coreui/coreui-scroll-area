import { ScrollArea } from '@coreui/scroll-area'
import '@coreui/scroll-area/styles.css'

const root = document.querySelector('#files')
const area = new ScrollArea(root, { orientation: 'vertical', autoHide: false })

function logPosition() {
  console.log(area.viewport.scrollTop)
}

area.viewport.addEventListener('scroll', logPosition)

export function unmount() {
  area.viewport.removeEventListener('scroll', logPosition)
  area.dispose()
}
