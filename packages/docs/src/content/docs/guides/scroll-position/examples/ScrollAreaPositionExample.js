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
const progress = document.querySelector('#progress')
function measure() {
  progress.textContent = Math.round(area.getScrollProgress().y * 100) + '%'
  position.textContent = Math.round(area.viewport.scrollTop) + ' px'
}
area.viewport.addEventListener('scroll', measure)
root.addEventListener('edgeLeft.coreui.scroll-area', measure)
document.querySelector('#bottom').addEventListener('click', () => area.scrollToEdge('bottom'))
document.querySelector('#back').addEventListener('click', () => area.scrollToEdge('top'))
