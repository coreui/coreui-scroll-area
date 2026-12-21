import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readFile } from 'node:fs/promises'
import { release } from 'node:os'
import * as playwright from 'playwright'
import { ScrollArea } from '@coreui/scroll-area'

const demo = new URL('../../../demo/index.html', import.meta.url)
const timeout = setTimeout(() => process.exit(2), 120000)
timeout.unref()

test('imports without a document and exposes the stylesheet', async () => {
  assert.equal(typeof ScrollArea, 'function')
  assert.match(
    await readFile(new URL(import.meta.resolve('@coreui/scroll-area/styles.css')), 'utf8'),
    /scroll-area-viewport/,
  )
})

async function drag(page, selector, dx, dy) {
  const box = await page.locator(selector).boundingBox()
  assert.ok(box, selector)
  const x = box.x + box.width / 2
  const y = box.y + box.height / 2
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x + dx, y + dy, { steps: 4 })
  await page.mouse.up()
}

const engines = process.env.BROWSERS?.split(',') ?? ['chromium', 'firefox', 'webkit']
for (const name of engines) {
  test(name, { timeout: 40000 }, async (t) => {
    const driver =
      name === 'webkit' && process.platform === 'darwin' && release().startsWith('23.')
        ? await import('playwright-core-mac14')
        : playwright
    const browser = await driver[name].launch({ timeout: 10000 })
    try {
      const page = await browser.newPage({ viewport: { width: 1200, height: 900 } })
      page.setDefaultTimeout(3500)
      const errors = []
      page.on('pageerror', (error) => errors.push(error.message))
      const run = (title, fn) =>
        t.test(title, async () => {
          await page.goto(demo.href, { timeout: 6000 })
          await page.waitForSelector('#menu[data-overflow-y]')
          await fn()
          assert.deepEqual(errors.splice(0), [])
        })

      await t.test('ESM leaves initialization to the caller, including nested areas', async () => {
        const area = (id, child) => `<div id="${id}" class="scroll-area" data-coreui-scroll-area
            data-coreui-auto-hide="false" style="height:100px;width:200px">
          <div class="scroll-area-viewport"><div class="scroll-area-content" style="height:400px">${child}</div></div>
        </div>`
        const html = `<!doctype html><link rel="stylesheet" href="/styles.css">${area('outer', area('inner', 'text'))}`
        await page.route('https://scroll-area.test/**', async (route) => {
          const path = new URL(route.request().url()).pathname
          if (path === '/') return route.fulfill({ contentType: 'text/html', body: html })
          if (!['/styles.css', '/index.js', '/scrollbar.js'].includes(path)) return route.abort()
          await route.fulfill({
            contentType: path.endsWith('.css') ? 'text/css' : 'text/javascript',
            body: await readFile(new URL('../dist' + path, import.meta.url)),
          })
        })
        await page.goto('https://scroll-area.test/', { timeout: 5000 })
        const state = await page.evaluate(async () => {
          const { ScrollArea } = await import('/index.js')
          const initial = document.querySelectorAll('.scroll-area-scrollbar').length
          const outer = new ScrollArea(document.querySelector('#outer'))
          const inner = new ScrollArea(document.querySelector('#inner'), { autoHide: true })
          const hidden = !document.querySelector('#inner').hasAttribute('data-scroll-visible')
          inner.viewport.scrollTop = 90
          outer.dispose()
          return [
            initial,
            hidden,
            inner.viewport.scrollTop,
            outer.viewport.scrollTop,
            document.querySelectorAll('#inner > .scroll-area-scrollbar').length,
            getComputedStyle(outer.viewport).overflowY,
          ]
        })
        assert.deepEqual(state, [0, true, 90, 0, 2, 'auto'])
      })

      await run('initializes HTML once and preserves list structure', async () => {
        assert.deepEqual(
          await page.evaluate(() => {
            const menu = document.querySelector('#menu')
            const area = window.coreui.ScrollArea.getOrCreateInstance(menu)
            return [
              menu.querySelectorAll('.scroll-area-scrollbar').length,
              menu.querySelector('.scroll-area-scrollbar').getAttribute('aria-hidden'),
              area.viewport.tabIndex,
              area.viewport.firstElementChild.matches('ul'),
              !!menu.querySelector('ul > li > a'),
              menu.hasAttribute('data-overflow-x'),
              document.querySelectorAll('#grid .scroll-area-scrollbar').length,
            ]
          }),
          [1, 'true', 0, true, true, false, 2],
        )
      })

      await run(
        'rejects invalid options, markup and duplicate initialization before mutation',
        async () => {
          const results = await page.evaluate(() => {
            const Class = window.coreui.ScrollArea
            const menu = document.querySelector('#menu')
            const fresh = document.createElement('div')
            fresh.className = 'scroll-area'
            fresh.append(menu.firstElementChild.cloneNode(true))
            return [
              [menu, {}],
              [fresh, { autoHide: 1 }],
              [fresh, { orientation: 'x' }],
              [menu.firstElementChild, {}],
              [Object.assign(document.createElement('div'), { className: 'scroll-area' }), {}],
            ].map(([root, options]) => {
              const before = root.outerHTML
              try {
                new Class(root, options)
                return false
              } catch (error) {
                return error instanceof TypeError && root.outerHTML === before
              }
            })
          })
          assert.deepEqual(results, [true, true, true, true, true])
        },
      )

      await run('measures collapsed, hidden, resized and growing content', async () => {
        await page.click('#menu summary')
        await page.waitForSelector('#menu:not([data-overflow-y])')
        assert.equal(await page.getAttribute('#menu .scroll-area-viewport', 'tabindex'), '-1')
        await page.click('#menu summary')
        await page.waitForSelector('#menu[data-overflow-y]')
        const before = await page.locator('#feed .scroll-area-thumb').boundingBox()
        await page.click('#add')
        await page.waitForFunction(
          (h) => document.querySelector('#feed .scroll-area-thumb').getBoundingClientRect().height < h,
          before.height,
        )
        await page.locator('#feed').evaluate((el) => (el.style.display = 'none'))
        await page.waitForFunction(
          () => !document.querySelector('#feed').hasAttribute('data-overflow-y'),
        )
        await page.locator('#feed').evaluate((el) => {
          el.style.display = ''
          el.style.height = '80px'
        })
        await page.waitForSelector('#feed[data-overflow-y]')
      })

      await run('keeps focus and moves the thumb with keyboard and programmatic scrolling', async () => {
        await page.focus('#menu .scroll-area-viewport')
        await page.keyboard.press('PageDown')
        await page.waitForFunction(
          () => document.querySelector('#menu .scroll-area-viewport').scrollTop > 0,
        )
        await page.locator('#grid .scroll-area-viewport').evaluate((el) => el.scrollTo(9999, 9999))
        await page.waitForFunction(() =>
          [...document.querySelectorAll('#grid .scroll-area-scrollbar')].every((track) => {
            const thumb = track.firstElementChild.getBoundingClientRect()
            const rect = track.getBoundingClientRect()
            return Math.abs(thumb.bottom - rect.bottom) < 1 || Math.abs(thumb.right - rect.right) < 1
          }),
        )
        assert.ok(
          await page
            .locator('#menu .scroll-area-viewport')
            .evaluate((el) => el === document.activeElement),
        )
      })

      await run('drags both axes, including RTL, without losing the previous focus', async () => {
        const x = '#grid [data-orientation="horizontal"] .scroll-area-thumb'
        const y = '#grid [data-orientation="vertical"] .scroll-area-thumb'
        await page.focus('#add')
        await drag(page, y, 0, 360)
        assert.ok(
          await page
            .locator('#grid .scroll-area-viewport')
            .evaluate((el) => el.scrollTop === el.scrollHeight - el.clientHeight),
        )
        assert.ok(await page.locator('#add').evaluate((el) => el === document.activeElement))
        await drag(page, x, 350, 0)
        const viewport = page.locator('#grid .scroll-area-viewport')
        assert.ok(await viewport.evaluate((el) => el.scrollLeft > 0))
        await page.check('#rtl')
        await viewport.evaluate((el) => el.scrollTo(0, 0))
        await page.waitForFunction(() => document.querySelector('#grid[data-scroll-rtl]'))
        const track = await page.locator('#grid [data-orientation="vertical"]').boundingBox()
        const root = await page.locator('#grid').boundingBox()
        assert.ok(Math.abs(root.x - track.x) < 1)
        await drag(page, x, -450, 0)
        assert.ok(
          await viewport.evaluate((el) => Math.abs(el.scrollLeft + el.scrollWidth - el.clientWidth) < 1),
        )
        await drag(page, x, 450, 0)
        assert.equal(await viewport.evaluate((el) => el.scrollLeft), 0)
      })

      await run('pages on track click, forwards wheel and allows chaining and zoom', async () => {
        const track = page.locator('#grid [data-orientation="vertical"]')
        const viewport = page.locator('#grid .scroll-area-viewport')
        await track.click({ position: { x: 6, y: 200 } })
        assert.ok(await viewport.evaluate((el) => el.scrollTop === el.clientHeight))
        const results = await track.evaluate((el) => {
          const viewport = el.parentElement.firstElementChild
          function wheel(ctrlKey = false) {
            return el.dispatchEvent(new WheelEvent('wheel', { deltaY: 40, ctrlKey, cancelable: true }))
          }
          const initial = viewport.scrollTop
          const zoom = wheel(true)
          const consumed = wheel()
          const delta = viewport.scrollTop - initial
          viewport.scrollTop = viewport.scrollHeight
          return [zoom, consumed, delta, wheel()]
        })
        assert.deepEqual(results, [true, false, 40, true])
      })

      await run('routes vertical wheel input over the horizontal track to the viewport', async () => {
        const track = page.locator('#grid [data-orientation="horizontal"]')
        const result = await track.evaluate((el) => {
          const viewport = el.parentElement.firstElementChild
          const allowed = el.dispatchEvent(new WheelEvent('wheel', { deltaY: 55, cancelable: true }))
          return [allowed, viewport.scrollTop, viewport.scrollLeft]
        })
        assert.deepEqual(result, [false, 55, 0])
      })

      if (name === 'chromium')
        await run('pans vertically from an empty horizontal track on a hybrid device', async () => {
          const session = await page.context().newCDPSession(page)
          const track = await page.locator('#grid [data-orientation="horizontal"]').boundingBox()
          const x = Math.floor(track.x + track.width - 10)
          const y = Math.floor(track.y + track.height / 2)
          await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] })
          await session.send('Input.dispatchTouchEvent', {
            type: 'touchMove',
            touchPoints: [{ x, y: y - 80 }],
          })
          await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
          await session.detach()
          const position = await page
            .locator('#grid .scroll-area-viewport')
            .evaluate((el) => [el.scrollTop, el.scrollLeft])
          assert.deepEqual(position, [80, 0])
        })

      await run('auto-hides after scroll but stays visible with focus', async () => {
        await page.check('#hide')
        const root = page.locator('#menu')
        const viewport = root.locator('.scroll-area-viewport')
        await viewport.evaluate((el) => (el.scrollTop = 70))
        await page.waitForSelector('#menu[data-scrolling][data-scroll-visible]')
        await page.waitForSelector('#menu:not([data-scrolling]):not([data-scroll-visible])')
        await viewport.focus()
        await page.waitForTimeout(700)
        assert.ok(await root.evaluate((el) => el.hasAttribute('data-scroll-visible')))
        await page.focus('#add')
        await page.waitForSelector('#menu:not([data-scroll-visible])')
      })

      await run('cancels the drag when the range disappears', async () => {
        const thumb = await page.locator('#feed .scroll-area-thumb').boundingBox()
        await page.mouse.move(thumb.x + 2, thumb.y + 5)
        await page.mouse.down()
        await page.waitForSelector('#feed[data-dragging]')
        await page.locator('#feed ol').evaluate((el) => el.replaceChildren())
        await page.waitForSelector('#feed:not([data-dragging]):not([data-overflow-y])')
        await page.mouse.up()
        await page.click('#add')
        assert.equal(await page.locator('#feed ol li').count(), 1)
      })

      await run('disposes during a drag and remounts with new options', async () => {
        const thumb = await page
          .locator('#grid [data-orientation="vertical"] .scroll-area-thumb')
          .boundingBox()
        await page.mouse.move(thumb.x + 2, thumb.y + 5)
        await page.mouse.down()
        assert.ok(await page.locator('#grid').evaluate((root) => root.hasAttribute('data-dragging')))
        const state = await page.evaluate(() => {
          const root = document.querySelector('#grid')
          const Class = window.coreui.ScrollArea
          const area = Class.getOrCreateInstance(root)
          const viewport = area.viewport
          area.dispose()
          area.dispose()
          area.update()
          const clean =
            root.children.length === 1 &&
            !root.hasAttribute('data-dragging') &&
            !root.hasAttribute('data-scroll-area')
          const next = new Class(root, { orientation: 'horizontal', autoHide: false })
          return [
            clean,
            next !== area,
            next.viewport === viewport,
            root.lastElementChild.dataset.orientation,
            root.hasAttribute('data-overflow-y'),
            getComputedStyle(viewport).overflowY,
          ]
        })
        await page.mouse.up()
        assert.deepEqual(state, [true, true, true, 'horizontal', false, 'hidden'])
      })
      if (name === 'chromium')
        await run('keeps native scrolling on touch-only devices', async () => {
          const touch = await browser.newPage({
            hasTouch: true,
            isMobile: true,
            viewport: { width: 390, height: 844 },
          })
          try {
            await touch.goto(demo.href, { timeout: 5000 })
            await touch.waitForSelector('#menu[data-overflow-y]', { timeout: 3000 })
            assert.deepEqual(
              await touch.evaluate(() => {
                const view = document.querySelector('#menu .scroll-area-viewport')
                view.scrollTop = 30
                return [
                  getComputedStyle(view).scrollbarWidth,
                  view.scrollTop,
                  getComputedStyle(view.nextElementSibling).display,
                ]
              }),
              ['auto', 30, 'none'],
            )
          } finally {
            await touch.close()
          }
        })
      if (name === 'chromium')
        await run('keeps native scrollbars in forced colors', async () => {
          await page.emulateMedia({ forcedColors: 'active' })
          assert.equal(
            await page
              .locator('#menu .scroll-area-scrollbar')
              .evaluate((el) => getComputedStyle(el).display),
            'none',
          )
          assert.equal(
            await page
              .locator('#menu .scroll-area-viewport')
              .evaluate((el) => getComputedStyle(el).scrollbarWidth),
            'auto',
          )
        })
    } finally {
      await browser.close()
    }
  })
}
