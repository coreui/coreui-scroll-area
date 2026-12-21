import { cp, glob, mkdir, readFile, writeFile } from 'node:fs/promises'
import { preview } from 'vite'

const root = new URL('../dist/', import.meta.url)
await mkdir(root, { recursive: true })
for (const framework of ['', 'angular', 'react', 'vue']) {
  const name = framework ? 'docs-' + framework : 'docs'
  const path = framework ? framework + '/docs' : 'docs'
  await cp(
    new URL('../packages/' + name + '/dist/', import.meta.url),
    new URL('scroll-area/' + path, root),
    { recursive: true },
  )
}

await cp(new URL('scroll-area/docs/index.html', root), new URL('index.html', root))
for await (const path of glob('scroll-area/**/*.html', { cwd: root })) {
  const file = new URL(path, root)
  const html = await readFile(file, 'utf8')
  await writeFile(
    file,
    html.replaceAll(/(<a\b[^>]*\bhref=")https:\/\/coreui\.io\/scroll-area\//g, '$1/scroll-area/'),
  )
}
export function serve(port) {
  return preview({
    appType: 'mpa',
    preview: { host: '127.0.0.1', port, strictPort: true },
  })
}

if (import.meta.main) {
  const server = await serve(4173)
  server.printUrls()
}
