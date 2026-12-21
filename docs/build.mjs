import { mkdir, readFile, writeFile } from 'node:fs/promises'

const read = async (path) => (await readFile(new URL(path, import.meta.url), 'utf8')).trim()
const core = '../packages/scroll-area/dist/'
const escape = (text) => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
const examples = {
  vanilla: 'files.html',
  react: 'Files.tsx',
  vue: 'Files.vue',
  angular: 'files.component.ts',
}
const files = await read('examples/files.html')
const tabs = []
for (const [id, file] of Object.entries(examples)) {
  const pkg = id === 'vanilla' ? 'scroll-area' : id + '-scroll-area'
  const { name, version } = JSON.parse(await read('../packages/' + pkg + '/package.json'))
  const archive = name.slice(1).replace('/', '-') + '-' + version + '.tgz'
  tabs.push(
    `<template id="${id}" data-archive="${archive}" data-file="${file}">${escape(await read('examples/' + file))}</template>`,
  )
}

const parts = {
  styles: (await read(core + 'styles.css')) + '\n' + (await read('page.css')),
  scripts: (await read(core + 'coreui-scroll-area.min.js')) + '\n;' + (await read('page.js')),
  files: files.slice(files.indexOf('<div')),
  examples: tabs.join('\n'),
  module: escape(await read('examples/module.js')),
  appearance: escape(await read('examples/appearance.css')),
  api: escape((await read(core + 'index.d.ts')).replace(/^ +#private;\n/m, '')),
}
const html = (await read('page.html')).replace(
  /\/\* (styles|scripts) \*\/|\{\{(\w+)\}\}/g,
  (_, asset, field) => {
    const key = asset ?? field
    if (!Object.hasOwn(parts, key)) throw new Error('Unknown placeholder ' + key)
    return parts[key]
  },
)
const output = new URL('dist/', import.meta.url)
await mkdir(output, { recursive: true })
await writeFile(new URL('index.html', output), html + '\n')
