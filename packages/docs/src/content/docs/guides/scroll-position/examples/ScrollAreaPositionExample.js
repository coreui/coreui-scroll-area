import { ScrollArea } from '@coreui/scroll-area'
import '@coreui/scroll-area/styles.css'
const area = new ScrollArea(document.querySelector('#history'), { orientation: 'vertical' })
const position = document.querySelector('#position')
area.viewport.addEventListener('scroll', () => {
  position.textContent = Math.round(area.viewport.scrollTop) + ' px'
})
document.querySelector('#back').addEventListener('click', () => area.viewport.scrollTo({ top: 0 }))
