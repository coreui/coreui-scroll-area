import { ScrollArea } from '@coreui/scroll-area'
import '@coreui/scroll-area/styles.css'

const root = document.querySelector('#queue')
const list = root.querySelector('ol')
const mode = document.querySelector('#mode')
const delay = document.querySelector('#delay')
const stable = document.querySelector('#stable')
const rtl = document.querySelector('#rtl')
const area = new ScrollArea(root, { orientation: 'vertical' })
const size = document.querySelector('#size')
const drag = document.querySelector('#drag')
const click = document.querySelector('#click')

function add() {
  const item = document.createElement('li')
  item.textContent = 'Task ' + (list.children.length + 1)
  list.append(item)
}

function reset() {
  list.replaceChildren()
  for (let i = 0; i < 8; i++) add()
  area.scrollToEdge('top')
}

mode.addEventListener('change', () => area.setVisibility(mode.value))
delay.addEventListener('change', () => area.setAutoHideDelay(Number(delay.value)))
size.addEventListener('change', () => {
  const length = Number(size.value)
  area.setThumbSizeLimits(length || 24, length)
})
drag.addEventListener('change', () => {
  if (drag.checked) area.enableThumbDrag()
  else area.disableThumbDrag()
})
click.addEventListener('change', () => {
  if (click.checked) area.enableTrackClick()
  else area.disableTrackClick()
})
stable.addEventListener('change', () => area.setScrollbarGutter(stable.checked ? 'stable' : 'overlay'))
rtl.addEventListener('change', () => {
  root.dir = rtl.checked ? 'rtl' : 'ltr'
})
document.querySelector('#short').addEventListener('click', () => {
  list.replaceChildren()
  add()
  add()
})
document.querySelector('#add').addEventListener('click', add)
document.querySelector('#reset').addEventListener('click', reset)
reset()
