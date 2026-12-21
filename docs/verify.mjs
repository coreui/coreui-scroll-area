import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { build } from 'esbuild'
import { compileScript, parse } from 'vue/compiler-sfc'
import { engines, launch } from '../tests/engines.mjs'

setTimeout(() => process.exit(2), 120000).unref()

const read = (file) => readFile(new URL(file, import.meta.url), 'utf8')
const style = await read('../packages/scroll-area/dist/styles.css')
const bundle = await read('../packages/scroll-area/dist/coreui-scroll-area.min.js')
const { descriptor } = parse(await read('examples/Files.vue'))
const vue = compileScript(descriptor, { id: 'files', inlineTemplate: true, genDefaultAs: 'Files' })
const apps = {
  react: `import { Files } from './docs/examples/Files'
    import { createRoot } from 'react-dom/client'
    createRoot(document.querySelector('app-files')).render(<Files />)`,
  angular: `import '@angular/compiler'
    import { FilesComponent } from './docs/examples/files.component'
    import { bootstrapApplication } from '@angular/platform-browser'
    bootstrapApplication(FilesComponent)`,
  vue: `${vue.content}
    import { createApp } from 'vue'
    createApp(Files).mount('app-files')`,
  module: "import './docs/examples/module.js'",
}
const scripts = {}
for (const [name, contents] of Object.entries(apps)) {
  const result = await build({
    stdin: { contents, resolveDir: process.cwd(), loader: name === 'react' ? 'tsx' : 'ts' },
    bundle: true,
    write: false,
    jsx: 'automatic',
    tsconfigRaw: { compilerOptions: { experimentalDecorators: true } },
    loader: { '.css': 'empty' },
    define: {
      'import.meta.env.DEV': 'false',
      'process.env.NODE_ENV': '"production"',
      __VUE_OPTIONS_API__: 'true',
      __VUE_PROD_DEVTOOLS__: 'false',
      __VUE_PROD_HYDRATION_MISMATCH_DETAILS__: 'false',
    },
  })
  scripts[name] = result.outputFiles[0].text
}

for (const name of engines) {
  const browser = await launch(name)
  try {
    const page = await browser.newPage()
    page.setDefaultTimeout(4500)
    const errors = []
    page.on('pageerror', (error) => errors.push(error.message))
    await page.goto(new URL('dist/index.html', import.meta.url).href, { timeout: 10000 })
    const text = (selector) => page.locator(selector).textContent()
    await page.click('#source')
    await page.click('#theme')
    assert.equal(
      await page.locator('#theme').getAttribute('aria-pressed'),
      await page.evaluate(() => String(document.documentElement.dataset.theme === 'dark')),
    )
    for (const [id, file] of Object.entries({
      vanilla: 'files.html',
      react: 'Files.tsx',
      vue: 'Files.vue',
      angular: 'files.component.ts',
    })) {
      await page.click('[data-framework="' + id + '"]')
      assert.equal(await text('#sample'), (await read('examples/' + file)).trim())
      await page.check('#hide')
      await page.check('#rtl')
      assert.match(await text('#sample'), /dir="rtl"/)
      assert.match(await text('#sample'), /true/)
      await page.waitForSelector('#files[data-scroll-rtl]')
      await page.uncheck('#hide')
      await page.uncheck('#rtl')
    }
    await page.click('#source')
    for (const [axis, x, y] of [
      ['both', true, true],
      ['vertical', false, true],
      ['horizontal', true, false],
    ]) {
      await page.selectOption('#axis', axis)
      await page.waitForFunction(
        ([x, y]) => {
          const el = document.querySelector('#orders')
          return el.hasAttribute('data-overflow-x') === x && el.hasAttribute('data-overflow-y') === y
        },
        [x, y],
      )
    }
    await page.click('#add')
    assert.equal(await page.locator('#orders tbody tr:visible').count(), 8)
    await page.click('#reset')
    assert.equal(await page.locator('#orders tbody tr:visible').count(), 7)
    await page.fill('#size', '12')
    assert.match(await text('#css'), /12px/)
    for (const width of [320, 390, 768, 1280]) {
      await page.setViewportSize({ width, height: 800 })
      if (width < 900) {
        await page.click('#contents')
        await page.click('nav a[href="#api"]')
        assert.equal(await page.locator('#sections').isVisible(), false)
        assert.equal(new URL(page.url()).hash, '#api')
      }
      assert.equal(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        true,
        `overflow at ${width}px`,
      )
    }
    await page.close()
    const html = await read('examples/files.html')
    for (const mode of ['vanilla', ...Object.keys(scripts)]) {
      const example = await browser.newPage()
      example.on('pageerror', (error) => errors.push(error.message))
      const markup =
        mode === 'vanilla'
          ? html
          : '<style>' +
            style +
            '</style>' +
            (mode === 'module' ? html.slice(html.indexOf('<div')) : '<app-files></app-files>')
      await example.route('https://files.test/**', (route) => {
        const path = new URL(route.request().url()).pathname
        if (path === '/styles.css') return route.fulfill({ contentType: 'text/css', body: style })
        if (path.endsWith('.js')) return route.fulfill({ contentType: 'text/javascript', body: bundle })
        return route.fulfill({ contentType: 'text/html', body: '<!doctype html>' + markup })
      })
      await example.goto('https://files.test/', { timeout: 10000 })
      if (mode !== 'vanilla') await example.addScriptTag({ content: scripts[mode] })
      await example.waitForSelector('.scroll-area[data-overflow-y]', { timeout: 5000 })
      const viewport = example.locator('.scroll-area-viewport')
      assert.equal(await viewport.getAttribute('aria-label'), 'Project files')
      await viewport.evaluate((el) => (el.scrollTop = 100))
      assert.ok(await viewport.evaluate((el) => el.scrollTop > 0))
      if (await example.locator('button').count()) {
        await example.locator('button').click({ timeout: 3000 })
        assert.equal(await viewport.evaluate((el) => el.scrollTop), 0)
      }
      await example.close()
      console.log(name, mode, 'OK')
    }
    assert.deepEqual(errors, [])
  } finally {
    await browser.close()
  }
}
