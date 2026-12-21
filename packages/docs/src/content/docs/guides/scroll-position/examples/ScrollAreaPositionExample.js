import { ScrollArea } from '@coreui/scroll-area'
import '@coreui/scroll-area/styles.css'
const root = document.querySelector('#history')
const list = root.querySelector('ul')
const loaded = document.querySelector('#loaded')
function loadMore() {
  const count = list.children.length
  if (count >= 50) return
  for (let i = count; i < count + 10; i++) {
    const item = document.createElement('li')
    item.textContent = 'Version ' + (50 - i)
    list.append(item)
  }
  loaded.textContent = list.children.length + ' of 50'
}
loadMore()
const area = new ScrollArea(root, { orientation: 'vertical' })
root.addEventListener('edgeReached.coreui.scroll-area', (event) => {
  if (event.detail.edge === 'bottom') loadMore()
})
const position = document.querySelector('#position')
area.viewport.addEventListener('scroll', () => {
  position.textContent = Math.round(area.viewport.scrollTop) + ' px'
})
document.querySelector('#back').addEventListener('click', () => area.viewport.scrollTo({ top: 0 }))
