import { mkdir, readFile, writeFile } from 'node:fs/promises'
import ts from 'typescript'

const descriptions = {
  ariaLabel: 'Accessible name for the viewport.',
  ariaLabelledby: 'IDs of the elements that name the viewport. Takes precedence over a direct label.',
  autoHide:
    'Start fading the tracks out after 600 ms of inactivity outside the area. Set to `false` to show them whenever content overflows.',
  orientation: 'Enable the specified axes. The other axis is hidden in a single-axis layout.',
  overflowEdgeThreshold:
    'Show each edge attribute when the remaining distance exceeds this number of pixels. Use a finite, non-negative value.',
  scrollbarGutter:
    'Use `stable` to reserve space for each enabled custom scrollbar, even while hidden. With `overlay`, tracks sit over the content.',
  viewport: 'The native scrolling element. Use its `scrollTop`, `scrollLeft` and `scrollTo()`.',
  update:
    'Measure immediately, for example after a stylesheet changes the scroll range without a resize or DOM mutation.',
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
    return { name, type, description: descriptions[name] }
  })

for (const framework of ['react', 'vue', 'angular']) {
  const site = 'docs-' + framework
  const name = framework === 'angular' ? 'ScrollAreaComponent' : 'CScrollArea'
  const data = JSON.parse(await read(site + '/src/api/' + name + '.api.json'))
  for (const prop of data.props) {
    prop.description ||= prop.name === 'onScroll' ? scroll : descriptions[prop.name]
    const option = options.find((item) => item.name === prop.name)
    if (option) {
      prop.type = option.type
      prop.default = String(prop.default)
      if (framework === 'react') option.default = prop.default
    }
  }
  for (const event of data.events ?? []) event.description ||= scroll
  for (const slot of data.slots ?? []) slot.description ||= 'Content inside the scrolling viewport.'
  await save(site, data)
}
await save('docs', { name: 'ScrollAreaOptions', props: options })
await save('docs', { name: 'ScrollArea', props: methods })
