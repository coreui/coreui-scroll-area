import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { build } from 'esbuild'
import { engines, launch } from './engines.mjs'
import { render } from './render.mjs'

setTimeout(() => process.exit(2), 120000).unref()

const css = await readFile(new URL(import.meta.resolve('@coreui/scroll-area/styles.css')), 'utf8')
const apps = new Map()
for (const [framework, renderApp] of Object.entries(render)) {
  const html = await renderApp()
  test(`${framework} renders native scrolling on the server`, () => {
    const viewport = html.match(/<div[^>]*class="scroll-area-viewport"[^>]*>/)?.[0]
    assert.ok(viewport)
    assert.match(viewport, /aria-label="Activity"/)
    assert.match(viewport, /role="group"/)
    assert.match(viewport, /tabindex="0"/i)
    assert.match(html, /scroll-area-content"><p>First<\/p>/)
    assert.doesNotMatch(html, /scroll-area-scrollbar|data-scroll-area/)
  })
  const buildResult = await build({
    entryPoints: [`tests/apps/${framework}.mjs`],
    bundle: true,
    write: false,
    format: 'esm',
    define: {
      'import.meta.env.DEV': 'true',
      'process.env.NODE_ENV': '"development"',
      __VUE_OPTIONS_API__: 'true',
      __VUE_PROD_DEVTOOLS__: 'false',
      __VUE_PROD_HYDRATION_MISMATCH_DETAILS__: 'false',
    },
  })
  apps.set(framework, { html, script: buildResult.outputFiles[0].text })
}

for (const name of engines) {
  test(`${name} adapters`, { timeout: 35000 }, async (t) => {
    const browser = await launch(name)
    try {
      for (const [framework, { html, script }] of apps) {
        await t.test(framework, async (t) => {
          const page = await browser.newPage()
          t.after(() => page.close())
          page.setDefaultTimeout(4000)
          const errors = []
          page.on('pageerror', (error) => errors.push(error.message))
          page.on('console', (message) => {
            if (
              name === 'firefox' &&
              message.text().includes('This site appears to use a scroll-linked positioning effect')
            )
              return
            if (message.type() === 'error' || message.type() === 'warning') errors.push(message.text())
          })
          await page.route('https://scroll-area.test/**', (route) => {
            if (route.request().url().endsWith('/app.js')) {
              return route.fulfill({ contentType: 'text/javascript', body: script })
            }
            return route.fulfill({ contentType: 'text/html', body: html })
          })
          await page.goto('https://scroll-area.test/', { timeout: 6000 })
          await page.addStyleTag({
            content: css + '.panel{width:240px} p{margin:0;height:700px;width:500px}',
          })
          await page.evaluate(async () => {
            window.edges = []
            window.events = []
            window.root = document.querySelector('.panel')
            window.viewport = root.querySelector('.scroll-area-viewport')
            window.item = viewport.querySelector('p')
            viewport.addEventListener('scroll', (event) => {
              window.original = event
            })
            const { hydrate } = await import('/app.js')
            window.app = await hydrate()
          })
          assert.deepEqual(errors, [])
          await page.waitForSelector('.panel[data-overflow-y]')
          const tracks = page.locator('.panel > .scroll-area-scrollbar')

          await t.test('hydrates the server viewport and projects content once', async () => {
            assert.deepEqual(await page.evaluate(() => edges), [])
            assert.equal(await tracks.count(), 2)
            assert.equal(await page.getByRole('group', { name: 'Activity' }).count(), 1)
            assert.equal(
              await page.evaluate(
                () =>
                  app.handle().viewport === viewport &&
                  viewport.isConnected &&
                  item.isConnected &&
                  root.clientHeight === 120 &&
                  root.hasAttribute('data-overflow-x') &&
                  root.dataset.scrollbarVisibility === 'hover' &&
                  !root.hasAttribute('data-scroll-visible') &&
                  !root.hasAttribute('aria-label'),
              ),
              true,
            )
          })

          await t.test('forwards the original scroll event once', async () => {
            await page.evaluate(() => {
              app.handle().viewport.scrollTop = 90
            })
            await page.waitForFunction(() => events.length)
            assert.equal(await page.evaluate(() => events.length === 1 && events[0] === original), true)
          })

          await t.test('keeps focus and position when options and names change', async () => {
            await page.evaluate(async () => {
              viewport.focus()
              await app.change({
                orientation: 'vertical',
                visibility: 'auto',
                ariaLabelledby: 'heading',
              })
            })
            assert.equal(await tracks.count(), 1)
            assert.equal(await tracks.getAttribute('data-orientation'), 'vertical')
            assert.equal(await page.getByRole('group', { name: 'History' }).count(), 1)
            assert.equal(
              await page.evaluate(
                () =>
                  app.handle().viewport === viewport &&
                  document.activeElement === viewport &&
                  viewport.scrollTop === 90 &&
                  !viewport.hasAttribute('aria-label') &&
                  !root.hasAttribute('data-overflow-x'),
              ),
              true,
            )
            await page.evaluate(async () => {
              viewport.blur()
              await app.change({ ariaLabel: '', ariaLabelledby: '' })
            })
            assert.equal(await page.getByRole('group').count(), 0)
            await page.waitForFunction(() => !root.hasAttribute('data-scrolling'))
            await page.waitForTimeout(650)
            assert.equal(await page.evaluate(() => root.hasAttribute('data-scroll-visible')), true)
            await page.evaluate(() => app.change({ visibility: 'hover' }))
            await page.waitForFunction(() => !root.hasAttribute('data-scroll-visible'))
          })

          await t.test('remeasures content and exposes update on the current instance', async () => {
            await page.evaluate(() => {
              item.style.height = '20px'
            })
            await page.waitForFunction(() => viewport.tabIndex === -1)
            assert.equal(
              await page.evaluate(() => {
                item.style.height = '500px'
                app.handle().update()
                return viewport.tabIndex === 0 && root.hasAttribute('data-overflow-y')
              }),
              true,
            )
          })

          await t.test('updates gutter and edge threshold without replacing the viewport', async () => {
            await page.evaluate(() =>
              app.change({ scrollbarGutter: 'stable', overflowEdgeThreshold: 30 }),
            )
            await page.evaluate(() => {
              viewport.scrollTop = 25
            })
            await page.waitForFunction(
              () => root.style.getPropertyValue('--cui-scroll-area-overflow-y-start') === '25px',
            )
            assert.deepEqual(
              await page.evaluate(() => [
                app.handle().viewport === viewport,
                viewport.clientWidth,
                viewport.clientHeight,
                root.hasAttribute('data-overflow-y-start'),
                root.hasAttribute('data-overflow-y-end'),
              ]),
              [true, 226, 120, false, true],
            )
            await page.evaluate(() =>
              app.change({ scrollbarGutter: 'overlay', overflowEdgeThreshold: 10 }),
            )
            await page.waitForSelector('.panel[data-overflow-y-start]')
            assert.deepEqual(
              await page.evaluate(() => [viewport.clientWidth, viewport.scrollTop]),
              [240, 25],
            )
          })

          await t.test(
            'forwards edge changes once and changes visibility without resetting scroll',
            async () => {
              await page.evaluate(async () => {
                edges.length = 0
                await app.change({ visibility: 'scroll', autoHideDelay: 100, overflowEdgeThreshold: 0 })
                viewport.scrollTop = viewport.scrollHeight
              })
              await page.waitForFunction(() => edges.length > 0)
              await page.waitForSelector(
                '.panel[data-scrollbar-visibility="scroll"][data-scrolling]:not([data-scroll-visible])',
              )
              assert.deepEqual(await page.evaluate(() => edges), ['reached:bottom'])
              await page.evaluate(async () => {
                await app.change({ ariaLabel: 'History' })
                item.style.height = '600px'
                app.handle().update()
              })
              await page.waitForFunction(() => edges.length === 2)
              assert.deepEqual(
                await page.evaluate(async () => {
                  await app.change({ visibility: 'always' })
                  return [
                    root.dataset.scrollbarVisibility,
                    app.handle().viewport === viewport,
                    viewport.scrollTop,
                    ...edges,
                  ]
                }),
                ['always', true, 380, 'reached:bottom', 'left:bottom'],
              )
            },
          )

          await t.test('reports invalid visibility and delay and uses the defaults', async () => {
            await page.evaluate(() => app.change({ visibility: 'never', autoHideDelay: -1 }))
            assert.equal(errors.length, 1)
            assert.match(errors.shift(), /autoHideDelay.*visibility/)
            assert.equal(await page.locator('.panel').getAttribute('data-scrollbar-visibility'), 'hover')
            await page.evaluate(() => app.change({ visibility: 'auto', autoHideDelay: 0 }))
          })

          await t.test('exposes edge methods and updates thumb settings on the same track', async () => {
            const thumb = tracks.locator('.scroll-area-thumb')
            assert.deepEqual(
              await page.evaluate(async () => {
                const track = root.lastElementChild
                const handle = app.handle()
                await app.change({
                  minThumbSize: 38,
                  maxThumbSize: 38,
                  thumbDrag: false,
                  trackClick: false,
                })
                handle.scrollToEdge('bottom', 'instant')
                const bottom = handle.getScrollProgress()
                handle.scrollToEdge('top')
                return [
                  root.lastElementChild === track,
                  track.firstElementChild.offsetHeight,
                  bottom,
                  handle.getScrollProgress(),
                ]
              }),
              [true, 38, { x: 0, y: 1 }, { x: 0, y: 0 }],
            )
            await page.waitForFunction(() => {
              const track = root.lastElementChild
              return (
                track.getBoundingClientRect().top === track.firstElementChild.getBoundingClientRect().top
              )
            })
            const box = await tracks.boundingBox()
            await page.mouse.move(box.x + 2, box.y + 2)
            await page.mouse.down()
            await page.mouse.move(box.x + 2, box.y + 40)
            await page.mouse.up()
            await page.mouse.click(box.x + 2, box.y + 100)
            assert.equal(await page.evaluate(() => viewport.scrollTop), 0)
            await page.evaluate(() =>
              app.change({ minThumbSize: 8, maxThumbSize: 14, trackClick: true, thumbDrag: true }),
            )
            assert.equal(await thumb.evaluate((el) => el.offsetHeight), 14)
            await page.mouse.click(box.x + 2, box.y + 100)
            assert.ok((await page.evaluate(() => viewport.scrollTop)) > 0)
          })

          await t.test('recovers from invalid thumb limits', async () => {
            await page.evaluate(() => app.change({ minThumbSize: 60, maxThumbSize: 10 }))
            assert.equal(errors.length, 1)
            assert.match(errors.shift(), /minThumbSize/)
            assert.equal(
              await tracks.locator('.scroll-area-thumb').evaluate((el) => el.offsetHeight),
              24,
            )
            await page.evaluate(() => app.change({ minThumbSize: 24, maxThumbSize: 0 }))
          })

          await t.test('reports invalid orientation and recovers on the next change', async () => {
            await page.evaluate(() => app.change({ orientation: 'diagonal' }))
            assert.equal(await tracks.count(), 2)
            assert.equal(errors.length, 1)
            assert.match(errors.shift(), /ScrollArea expects/)
            await page.evaluate(() => app.change({ orientation: 'horizontal' }))
            assert.equal(await tracks.count(), 1)
            assert.equal(await tracks.getAttribute('data-orientation'), 'horizontal')
          })

          await t.test('disconnects the core when the framework removes the component', async () => {
            assert.equal(
              await page.evaluate(async () => {
                await app.unmount()
                viewport.dispatchEvent(new Event('scroll'))
                return (
                  !viewport.isConnected &&
                  !root.hasAttribute('data-scroll-area') &&
                  !root.hasAttribute('data-scrolling') &&
                  !root.querySelector('.scroll-area-scrollbar')
                )
              }),
              true,
            )
          })
          if (framework === 'angular') {
            await t.test(
              'uses hover by default and skips change detection without a viewportScroll listener',
              async () => {
                await page.goto('https://scroll-area.test/', { timeout: 6000 })
                assert.deepEqual(
                  await page.evaluate(async () => (await import('/app.js')).mountDefaults()),
                  { checks: 0, visibility: 'hover' },
                )
              },
            )
          }
          assert.deepEqual(errors, [])
        })
      }
    } finally {
      await browser.close()
    }
  })
}
