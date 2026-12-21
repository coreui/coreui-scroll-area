import { copyFile } from 'node:fs/promises'
import { build } from 'esbuild'

await copyFile('src/styles.css', 'dist/styles.css')
await build({
  entryPoints: ['src/browser.ts'],
  outfile: 'dist/coreui-scroll-area.min.js',
  bundle: true,
  minify: true,
  format: 'iife',
  target: ['chrome123', 'firefox129', 'safari17.5'],
})
