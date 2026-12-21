import { mkdir, readFile, writeFile } from 'node:fs/promises'
import ts from 'typescript'

const descriptions = {
  ariaLabel: 'Accessible name for the viewport.',
  ariaLabelledby: 'IDs of the elements that name the viewport. Takes precedence over a direct label.',
  autoHide: 'Use hover for true and auto for false when visibility is omitted.',
  autoHideDelay:
    'Delay in milliseconds before hover or scroll tracks start fading out. Accepts values from 0 to 2147483647.',
  visibility: 'Choose hover, scroll, auto or always. An explicit mode overrides autoHide.',
  edgeLeft:
    'Fires when the distance from an edge exceeds the threshold. Receives top, bottom, start or end.',
  edgeReached:
    'Fires when the distance to an edge drops to or below the threshold. Receives top, bottom, start or end.',
  maxThumbSize:
    'Maximum thumb length in pixels. Zero removes the upper limit. A positive maximum must be at least minThumbSize.',
  minThumbSize: 'Minimum thumb length in pixels, capped at half the track on short tracks.',
  thumbDrag: 'Allow dragging the thumb.',
  trackClick: 'Scroll one viewport when the track outside the thumb is clicked.',
  orientation: 'Enable the specified axes. The other axis is hidden in a single-axis layout.',
  overflowEdgeThreshold:
    'Show each edge attribute when the remaining distance exceeds this number of pixels. Use a finite, non-negative value.',
  scrollbarGutter:
    'Use `stable` to reserve space for each enabled custom scrollbar, even while hidden. With `overlay`, tracks sit over the content.',
  viewport: 'The native scrolling element. Use its `scrollTop`, `scrollLeft` and `scrollTo()`.',
  update:
    'Measure immediately, for example after a stylesheet changes the scroll range without a resize or DOM mutation.',
  getScrollProgress: 'Return logical x and y fractions from 0 to 1. Inactive axes return 0.',
  scrollToEdge:
    'Scroll to top, bottom, start or end on one axis. The optional behavior is auto, instant or smooth.',
  setOrientation: 'Change the enabled axes without replacing the viewport.',
  setScrollbarGutter: 'Switch between overlay and stable spacing.',
  setVisibility: 'Switch between hover, scroll, auto and always.',
  setAutoHideDelay: 'Change the delay before tracks start fading out, in milliseconds.',
  setOverflowEdgeThreshold: 'Change the edge threshold in pixels without firing edge events.',
  setThumbSizeLimits:
    'Apply the minimum and maximum lengths together in pixels. Zero disables the maximum.',
  setMinThumbSize: 'Change the minimum thumb length in pixels.',
  setMaxThumbSize: 'Change the maximum thumb length in pixels. Zero removes the limit.',
  enableAutoHide: 'Switch to hover visibility.',
  disableAutoHide: 'Switch to auto visibility.',
  enableThumbDrag: 'Allow dragging the thumb.',
  disableThumbDrag: 'Stop dragging and ignore thumb presses.',
  enableTrackClick: 'Allow clicks on the track to scroll one page.',
  disableTrackClick: 'Ignore track clicks while preserving wheel and touch scrolling.',
  dispose: 'Disconnect observers, remove generated tracks and restore native scrolling.',
  getOrCreateInstance: 'Return the existing instance or create one. Options apply only at creation.',
  constructor: 'Create a scroll area on a root that has a viewport and a content element.',
}
const scroll = 'Receives the original scroll event from the viewport.'
const packages = new URL('../packages/', import.meta.url)
const read = (file) => readFile(new URL(file, packages), 'utf8')

async function save(site, data) {
  const directory = new URL(site + '/src/api/', packages)
  await mkdir(directory, { recursive: true })
  await writeFile(new URL(data.name + '.api.json', directory), JSON.stringify(data, null, 2) + '\n')
}

const source = ts.createSourceFile(
  'index.d.ts',
  await read('scroll-area/dist/index.d.ts'),
  ts.ScriptTarget.Latest,
  true,
)
const members = (name) => source.statements.find((statement) => statement.name?.text === name).members
const options = members('ScrollAreaOptions').map((field) => ({
  name: field.name.text,
  type: field.type.getText(),
  description: descriptions[field.name.text],
}))
const methods = members('ScrollArea')
  .filter((member) => !member.name || !ts.isPrivateIdentifier(member.name))
  .map((member) => {
    const name = member.name?.text ?? 'constructor'
    const type = member.parameters
      ? '(' +
        member.parameters.map((param) => param.getText()).join(', ') +
        ') => ' +
        (member.type?.getText() ?? 'ScrollArea')
      : member.type.getText()
    return { name, type: type.replace(/\s+/g, ' '), description: descriptions[name] }
  })

for (const framework of ['react', 'vue', 'angular']) {
  const site = 'docs-' + framework
  const name = framework === 'angular' ? 'ScrollAreaComponent' : 'CScrollArea'
  const data = JSON.parse(await read(site + '/src/api/' + name + '.api.json'))
  for (const prop of data.props) {
    prop.description ||= prop.name === 'onScroll' ? scroll : descriptions[prop.name]
    if (prop.name === 'onEdgeLeft') prop.description = descriptions.edgeLeft
    if (prop.name === 'onEdgeReached') prop.description = descriptions.edgeReached
    const option = options.find((item) => item.name === prop.name)
    if (option) {
      prop.type = option.type
      if (prop.default != null) prop.default = String(prop.default)
      if (prop.name === 'visibility') prop.default = 'hover'
      if (framework === 'react') option.default = prop.default
    }
  }
  for (const event of data.events ?? []) event.description ||= descriptions[event.name] ?? scroll
  for (const slot of data.slots ?? []) slot.description ||= 'Content inside the scrolling viewport.'
  await save(site, data)
  await save(site, {
    name: 'ScrollAreaHandle',
    props: methods.filter((method) =>
      ['viewport', 'getScrollProgress', 'scrollToEdge', 'update'].includes(method.name),
    ),
  })
}
await save('docs', { name: 'ScrollAreaOptions', props: options })
await save('docs', { name: 'ScrollArea', props: methods })
