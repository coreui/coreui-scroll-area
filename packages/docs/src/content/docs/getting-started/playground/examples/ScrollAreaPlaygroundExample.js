import { ScrollArea } from '@coreui/scroll-area'
import '@coreui/scroll-area/styles.css'

const root = document.querySelector('#queue')
const list = root.querySelector('ol')
const hide = document.querySelector('#hide')
let area = new ScrollArea(root, { autoHide: false, orientation: 'vertical' })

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

hide.addEventListener('change', () => {
  area.dispose()
  area = new ScrollArea(root, { autoHide: hide.checked, orientation: 'vertical' })
})
document.querySelector('#add').addEventListener('click', add)
document.querySelector('#reset').addEventListener('click', reset)
reset()
