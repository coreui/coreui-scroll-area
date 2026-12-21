import { ScrollArea } from '@coreui/scroll-area'
import '@coreui/scroll-area/styles.css'

const root = document.querySelector('#queue')
const list = root.querySelector('ol')
const mode = document.querySelector('#mode')
const delay = document.querySelector('#delay')
const stable = document.querySelector('#stable')
const rtl = document.querySelector('#rtl')
function createArea() {
  return new ScrollArea(root, {
    visibility: mode.value,
    autoHideDelay: Number(delay.value),
    orientation: 'vertical',
    scrollbarGutter: stable.checked ? 'stable' : 'overlay',
  })
}
let area = createArea()

function add() {
  const item = document.createElement('li')
  item.textContent = 'Task ' + (list.children.length + 1)
  list.append(item)
}

function reset() {
  list.replaceChildren()
  for (let i = 0; i < 8; i++) add()
  area.viewport.scrollTo({ top: 0 })
}

for (const control of [mode, delay, stable]) {
  control.addEventListener('change', () => {
    area.dispose()
    area = createArea()
  })
}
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
