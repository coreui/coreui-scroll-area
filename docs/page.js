const byId = (id) => document.getElementById(id)
const { ScrollArea } = window.coreui
const frameworks = {
  vanilla: {
    name: 'Vanilla JS',
    install: 'the JavaScript package',
    axis: 'data-coreui-orientation="both"',
    hide: 'data-coreui-auto-hide="false"',
    event: "area.viewport.addEventListener('scroll', listener)",
    position:
      "const area = window.coreui.ScrollArea.getOrCreateInstance(document.querySelector('#files'))\narea.viewport.scrollTo({ top: 0 })",
  },
  react: {
    name: 'React',
    install: 'the core and React packages for React 18 or 19',
    axis: 'orientation="both"',
    hide: 'autoHide={false}',
    event: 'onScroll',
    handle: 'a ref typed as ScrollAreaHandle',
    position: 'area.current?.viewport.scrollTo({ top: 0 })',
  },
  vue: {
    name: 'Vue',
    install: 'the core and Vue packages for Vue 3.5',
    axis: 'orientation="both"',
    hide: ':auto-hide="false"',
    event: '@scroll',
    handle: 'a template ref typed as ScrollAreaHandle',
    position: 'area.value?.viewport.scrollTo({ top: 0 })',
  },
  angular: {
    name: 'Angular',
    install: 'the core and Angular packages for Angular 22',
    axis: 'orientation="both"',
    hide: '[autoHide]="false"',
    event: '(viewportScroll)',
    handle: 'the #area template reference',
    position: '<button type="button" (click)="area.viewport.scrollTo({ top: 0 })">Back to top</button>',
  },
}

const files = byId('files')
const orders = byId('orders')
const axis = byId('axis')
const rtl = byId('rtl')
const hide = byId('hide')
const buttons = document.querySelectorAll('[data-framework]')
let framework = 'vanilla'
let list = ScrollArea.getOrCreateInstance(files)
let table = ScrollArea.getOrCreateInstance(orders)

function refreshCode() {
  const template = byId(framework)
  const { hide: attr, axis: orientation } = frameworks[framework]
  byId('sample').textContent = template.content.textContent
    .replace(attr, attr.replace('false', String(hide.checked)))
    .replace('dir="ltr"', rtl.checked ? 'dir="rtl"' : 'dir="ltr"')
  byId('axis-code').textContent = orientation.replace('both', axis.value)
}

function choose(id) {
  framework = id
  const info = frameworks[id]
  const html = id === 'vanilla'
  const kebab = html || id === 'vue'
  for (const button of buttons) button.setAttribute('aria-pressed', button.dataset.framework === id)
  for (const el of document.querySelectorAll('[data-for]')) {
    el.hidden = !el.dataset.for.split(' ').includes(id)
  }
  document.querySelector('.framework-name').textContent = info.name
  const archives = html ? ['vanilla'] : ['vanilla', id]
  byId('install').textContent =
    'npm install ' +
    archives.map((key) => '../coreui-scroll-area/' + byId(key).dataset.archive).join(' ')
  byId('install-target').textContent = info.install
  byId('event').textContent = info.event
  byId('position-code').textContent = info.position
  byId('handle').textContent = info.handle ?? ''
  byId('always').textContent = info.hide
  byId('label').textContent = kebab ? 'aria-label' : 'ariaLabel'
  byId('labelledby').textContent = kebab ? 'aria-labelledby' : 'ariaLabelledby'
  byId('sample').parentElement.dataset.file = byId(id).dataset.file
  refreshCode()
}

for (const button of buttons) button.onclick = () => choose(button.dataset.framework)
choose('vanilla')

function showCode(open) {
  byId('snippet').hidden = !open
  byId('source').setAttribute('aria-expanded', open)
  byId('source').querySelector('span').textContent = open ? 'Hide code' : 'Show code'
}
byId('source').onclick = () => showCode(byId('snippet').hidden)
byId('open-example').onclick = () => showCode(true)
if (location.hash === '#snippet') showCode(true)

const sizes = ['2.4 MB', '846 KB', '128 KB', '5.1 MB', '42 KB', '12 MB', '8.7 MB', '16 KB']
files.querySelectorAll('li').forEach((item, index) => {
  const size = document.createElement('span')
  size.textContent = sizes[index]
  item.append(size)
})
hide.onchange = () => {
  list.dispose()
  list = new ScrollArea(files, { autoHide: hide.checked })
  refreshCode()
}
rtl.onchange = () => {
  files.dir = rtl.checked ? 'rtl' : 'ltr'
  list.update()
  refreshCode()
}
byId('try-rtl').onclick = () => {
  rtl.checked = true
  rtl.onchange()
  rtl.focus()
  files.scrollIntoView({ block: 'center' })
}
byId('top').onclick = () => list.viewport.scrollTo({ top: 0 })

const customers = ['Alex Morgan', 'Sam Rivera', 'Ellie Hill', 'Kai Davis', 'Jamie Cole', 'Taylor Lee']
const products = ['Desk lamp', 'Sketchbook', 'Office chair', 'Card holder', 'Shelf', 'Wall clock']
const body = orders.querySelector('tbody')
function addRow() {
  const i = body.rows.length
  const row = body.insertRow()
  for (const cell of [
    1200 + i,
    customers[i % customers.length],
    products[i % products.length],
    i % 3 ? 'Shipped' : 'Ready',
    '$' + (i * 13 + 19),
  ]) {
    row.insertCell().textContent = cell
  }
}
function reset() {
  body.replaceChildren()
  for (let i = 0; i < 7; i++) addRow()
  table.viewport.scrollTo(0, 0)
}
function position() {
  byId('coords').textContent =
    'x = ' + Math.round(table.viewport.scrollLeft) + ', y = ' + Math.round(table.viewport.scrollTop)
}
table.viewport.addEventListener('scroll', position)
axis.onchange = () => {
  table.dispose()
  table = new ScrollArea(orders, { orientation: axis.value })
  table.viewport.scrollTo(0, 0)
  position()
  refreshCode()
}
byId('add').onclick = addRow
byId('reset').onclick = reset
byId('start').onclick = () => table.viewport.scrollTo(0, 0)
reset()

const custom = byId('custom')
const original = byId('css').textContent
function customize() {
  const size = byId('size').value + 'px'
  const color = byId('color').value
  document.querySelector('output').textContent = size
  const css = original.replace('8px', size).replace('#6755da', color)
  byId('css').textContent = css
  custom.style.cssText = css.slice(css.indexOf('{') + 1, css.indexOf('}'))
}
for (const color of [
  '#322b71',
  '#4838aa',
  '#6755da',
  '#917fee',
  '#baabff',
  '#bdd4ff',
  '#79b6fa',
  '#348ee5',
  '#2561b6',
  '#164687',
  '#103361',
]) {
  const swatch = document.createElement('span')
  swatch.style.backgroundColor = color
  swatch.textContent = color
  custom.querySelector('.scroll-area-content').append(swatch)
}
byId('size').oninput = byId('color').oninput = customize
customize()

function theme(dark) {
  document.documentElement.dataset.theme = dark ? 'dark' : 'light'
  byId('theme').setAttribute('aria-pressed', dark)
}
theme(matchMedia('(prefers-color-scheme: dark)').matches)
byId('theme').onclick = () => theme(document.documentElement.dataset.theme !== 'dark')

for (const block of document.querySelectorAll('pre')) {
  const copy = document.createElement('button')
  copy.textContent = 'Copy'
  copy.onclick = async () => {
    const code = block.querySelector('code')
    try {
      await navigator.clipboard.writeText(code.textContent)
      copy.textContent = 'Copied'
    } catch {
      const selection = window.getSelection()
      selection.selectAllChildren(code)
      copy.textContent = 'Selected'
    }
    setTimeout(() => (copy.textContent = 'Copy'), 1800)
  }
  block.append(copy)
}

const links = [...document.querySelectorAll('nav a')]
const contents = byId('contents')
contents.onclick = () =>
  contents.setAttribute('aria-expanded', contents.getAttribute('aria-expanded') !== 'true')
for (const link of links) link.onclick = () => contents.setAttribute('aria-expanded', 'false')
function highlight() {
  const bottom = window.scrollY + innerHeight >= document.documentElement.scrollHeight - 2
  const active = bottom
    ? links.at(-1)
    : (links.findLast((link) => document.querySelector(link.hash).getBoundingClientRect().top <= 115) ??
      links[0])
  for (const link of links) {
    if (link === active) link.setAttribute('aria-current', 'location')
    else link.removeAttribute('aria-current')
  }
}
window.addEventListener('scroll', highlight, { passive: true })
highlight()
