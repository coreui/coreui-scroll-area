import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readFile } from 'node:fs/promises'
import { ScrollArea } from '@coreui/scroll-area'
import { engines, launch } from '../../../tests/engines.mjs'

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

for (const name of engines) {
  test(name, { timeout: 40000 }, async (t) => {
    const browser = await launch(name)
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
            data-coreui-visibility="auto" style="height:100px;width:200px">
          <div class="scroll-area-viewport"><div class="scroll-area-content" style="height:400px">${child}</div></div>
        </div>`
        const html = `<!doctype html><link rel="stylesheet" href="/styles.css">${area('outer', area('inner', 'text'))}`
        await page.route('https://scroll-area.test/**', async (route) => {
          const path = new URL(route.request().url()).pathname
          if (path === '/') return route.fulfill({ contentType: 'text/html', body: html })
          if (!['/styles.css', '/index.js', '/options.js', '/scrollbar.js'].includes(path))
            return route.abort()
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
          const inner = new ScrollArea(document.querySelector('#inner'), { visibility: 'hover' })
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

      await t.test('the script adds ScrollArea to a coreui global that cannot be extended', async () => {
        await page.goto('about:blank')
        await page.evaluate(() => {
          window.coreui = Object.freeze({ Tooltip: 'kept' })
        })
        await page.addScriptTag({
          content: await readFile(new URL('../dist/coreui-scroll-area.min.js', import.meta.url), 'utf8'),
        })
        assert.deepEqual(errors.splice(0), [])
        assert.deepEqual(
          await page.evaluate(() => [window.coreui.Tooltip, typeof window.coreui.ScrollArea]),
          ['kept', 'function'],
        )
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
              [fresh, { minThumbSize: -1 }],
              [fresh, { maxThumbSize: NaN }],
              [fresh, { minThumbSize: 50, maxThumbSize: 30 }],
              [fresh, { thumbDrag: 1 }],
              [fresh, { trackClick: 'true' }],
              [fresh, { visibility: 'visible' }],
              [fresh, { autoHideDelay: -1 }],
              [fresh, { autoHideDelay: Infinity }],
              [fresh, { autoHideDelay: 2147483648 }],
              [fresh, { autoHideDelay: '100' }],
              [fresh, { orientation: 'x' }],
              [fresh, { overflowEdgeThreshold: -1 }],
              [fresh, { overflowEdgeThreshold: NaN }],
              [fresh, { overflowEdgeThreshold: '1' }],
              [fresh, { scrollbarGutter: 'auto' }],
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
          assert.deepEqual(results, Array(18).fill(true))
        },
      )

      await run('keeps a tabindex other than 0 and restores the original on dispose', async () => {
        assert.deepEqual(
          await page.locator('#menu').evaluate((root) => {
            const Class = window.coreui.ScrollArea
            Class.getOrCreateInstance(root).dispose()
            const view = root.firstElementChild
            return [null, '0', '-1', '3'].map((value) => {
              if (value === null) view.removeAttribute('tabindex')
              else view.setAttribute('tabindex', value)
              const area = new Class(root)
              const scrollable = view.getAttribute('tabindex')
              view.firstElementChild.hidden = true
              area.update()
              const fits = view.getAttribute('tabindex')
              view.firstElementChild.hidden = false
              area.dispose()
              return [scrollable, fits, view.getAttribute('tabindex')]
            })
          }),
          [
            ['0', '-1', null],
            ['0', '-1', '0'],
            ['-1', '-1', '-1'],
            ['3', '3', '3'],
          ],
        )
      })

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

      await run(
        'remeasures text overflow without resizing and fades on both range changes',
        async () => {
          await page.evaluate(() => {
            const root = document.querySelector('#grid')
            window.coreui.ScrollArea.getOrCreateInstance(root).dispose()
            root.style.cssText = 'width:280px;height:110px;--cui-scroll-area-fade-duration:400ms'
            root.firstElementChild.innerHTML =
              '<div class="scroll-area-content"><table style="width:auto;min-width:0"><tbody><tr><td style="white-space:nowrap">Order 7</td></tr></tbody></table></div>'
            new window.coreui.ScrollArea(root, { visibility: 'auto' })
            window.cell = root.querySelector('td')
            window.content = root.querySelector('.scroll-area-content')
            window.track = root.querySelector('[data-orientation="horizontal"]')
            window.box = [content.offsetWidth, content.offsetHeight]
          })
          await page.waitForSelector('#grid:not([data-overflow-x])')
          await page.waitForTimeout(100)
          for (const grow of [true, false]) {
            await page.evaluate((grow) => {
              cell.textContent = grow ? 'A'.repeat(120) : 'Order 7'
            }, grow)
            await page.waitForFunction((grow) => {
              const style = getComputedStyle(track)
              return (
                Number(style.opacity) > 0 &&
                Number(style.opacity) < 1 &&
                style.visibility === 'visible' &&
                style.pointerEvents === (grow ? 'auto' : 'none')
              )
            }, grow)
            await page.waitForFunction(
              (grow) => getComputedStyle(track).opacity === (grow ? '1' : '0'),
              grow,
            )
            assert.deepEqual(
              await page.evaluate(() => [
                content.offsetWidth === box[0] && content.offsetHeight === box[1],
                track.parentElement.hasAttribute('data-overflow-x'),
                track.parentElement.hasAttribute('data-overflow-x-end'),
                track.parentElement.firstElementChild.tabIndex,
              ]),
              [true, grow, grow, grow ? 0 : -1],
            )
          }
        },
      )

      await run(
        'tracks logical edge distances and thresholds through inherited direction changes',
        async () => {
          await page.evaluate(() => {
            const root = document.querySelector('#grid')
            const Class = window.coreui.ScrollArea
            Class.getOrCreateInstance(root).dispose()
            root.dataset.coreuiOverflowEdgeThreshold = '20'
            root.dataset.coreuiScrollbarGutter = 'stable'
            window.area = new Class(root)
            window.view = area.viewport
            window.edge = (suffix) => {
              const name = 'overflow-' + suffix
              return [
                root.hasAttribute('data-' + name),
                parseFloat(getComputedStyle(root).getPropertyValue('--cui-scroll-area-' + name)),
              ]
            }
            window.geometry = () => {
              const v = view.getBoundingClientRect()
              const x = root.querySelector('[data-orientation="horizontal"]').getBoundingClientRect()
              const y = root.querySelector('[data-orientation="vertical"]').getBoundingClientRect()
              const equal = (a, b) => Math.abs(a - b) < 0.01
              return [
                equal(v.width, x.width),
                equal(v.height, y.height),
                equal(x.top, v.bottom),
                equal(y.left, v.right),
                equal(y.right, v.left),
              ]
            }
          })
          assert.deepEqual(await page.evaluate(() => geometry()), [true, true, true, true, false])
          await page.evaluate(() => view.scrollTo(20, 21))
          await page.waitForFunction(() => edge('y-start')[0])
          assert.equal(
            await page
              .locator('#grid .scroll-area-content')
              .evaluate((content) =>
                getComputedStyle(content).getPropertyValue('--cui-scroll-area-overflow-y-start').trim(),
              ),
            '0px',
          )
          assert.deepEqual(await page.evaluate(() => [edge('x-start'), edge('y-start')]), [
            [false, 20],
            [true, 21],
          ])
          await page.evaluate(() => {
            document.documentElement.dir = 'rtl'
          })
          await page.waitForSelector('#grid[data-scroll-rtl]')
          assert.deepEqual(await page.evaluate(() => geometry()), [true, true, true, false, true])
          await page.evaluate(() => view.scrollTo(-37, view.scrollHeight))
          await page.waitForFunction(() => edge('x-start')[1] === 37 && !edge('y-end')[0])
          assert.deepEqual(
            await page.evaluate(() => [
              edge('x-start')[0],
              edge('x-end')[1] === view.scrollWidth - view.clientWidth - 37,
              edge('y-end'),
            ]),
            [true, true, [false, 0]],
          )
          await page.evaluate(() => view.scrollTo(-view.scrollWidth, 0))
          await page.waitForFunction(() => edge('x-end')[1] === 0 && !edge('x-end')[0])
          await page.evaluate(() => {
            document.documentElement.dir = 'ltr'
          })
          await page.waitForSelector('#grid:not([data-scroll-rtl])')
          assert.deepEqual(await page.evaluate(() => geometry()), [true, true, true, true, false])
          await page.evaluate(() => {
            view.firstElementChild.replaceChildren()
            area.dispose()
            document.documentElement.dir = 'rtl'
          })
          await page.waitForTimeout(80)
          assert.equal(
            await page
              .locator('#grid')
              .evaluate(
                (root) =>
                  !root.hasAttribute('data-scrollbar-gutter') &&
                  !root.hasAttribute('data-scroll-rtl') &&
                  !root.style.cssText.includes('overflow-') &&
                  !root.getAttributeNames().some((key) => key.startsWith('data-overflow-')),
              ),
            true,
          )
        },
      )

      await run('observes direction on an idle ancestor without a resize or scroll', async () => {
        await page.evaluate(() => {
          const parent = document.createElement('section')
          parent.id = 'language'
          parent.innerHTML =
            '<div class="scroll-area" style="width:200px;height:120px"><div class="scroll-area-viewport"><div class="scroll-area-content" style="height:300px"></div></div></div>'
          document.body.append(parent)
          new window.coreui.ScrollArea(parent.firstElementChild, {
            orientation: 'vertical',
            visibility: 'auto',
          })
        })
        await page.waitForSelector('#language [data-overflow-y]')
        await page.waitForTimeout(200)
        const track = page.locator('#language .scroll-area-scrollbar')
        const geometry = () => track.evaluate((el) => [el.offsetLeft, el.offsetWidth, el.offsetHeight])
        assert.deepEqual(await geometry(), [186, 14, 120])
        await page.locator('#language').evaluate((parent) => (parent.dir = 'rtl'))
        await page.waitForSelector('#language [data-scroll-rtl]')
        assert.deepEqual(await geometry(), [0, 14, 120])
      })

      await run('reserves a stable gutter on the enabled axis even when the content fits', async () => {
        const result = await page.evaluate(() => {
          const root = document.querySelector('#grid')
          const Class = window.coreui.ScrollArea
          Class.getOrCreateInstance(root).dispose()
          const view = root.firstElementChild
          view.innerHTML = '<div class="scroll-area-content">Short</div>'
          root.style.setProperty('--cui-scroll-area-size', '16px')
          return ['horizontal', 'vertical', 'both'].map((orientation) => {
            const area = new Class(root, { orientation, scrollbarGutter: 'stable' })
            const sizes = [
              root.clientWidth - view.clientWidth,
              root.clientHeight - view.clientHeight,
              view.tabIndex,
            ]
            area.dispose()
            return sizes
          })
        })
        assert.deepEqual(result, [
          [0, 20, -1],
          [20, 0, -1],
          [20, 20, -1],
        ])
      })

      await run('hides the track immediately with its parent panel', async () => {
        await page.waitForFunction(
          () => getComputedStyle(document.querySelector('#menu .scroll-area-scrollbar')).opacity === '1',
        )
        const hidden = await page.locator('#menu .scroll-area-scrollbar').evaluate((track) => {
          const { left, top } = track.getBoundingClientRect()
          track.parentElement.parentElement.style.visibility = 'hidden'
          return [
            getComputedStyle(track).visibility,
            track.contains(document.elementFromPoint(left + 5, top + 5)),
          ]
        })
        assert.deepEqual(hidden, ['hidden', false])
      })

      await run('fades on hover and leave and respects reduced motion', async () => {
        await page.mouse.move(1, 1)
        await page.check('#hide')
        const track = page.locator('#menu .scroll-area-scrollbar')
        assert.equal(
          await track.evaluate((el) => getComputedStyle(el).transitionDuration.split(',')[0]),
          '0.15s',
        )
        await page
          .locator('#menu')
          .evaluate((root) => root.style.setProperty('--cui-scroll-area-fade-duration', '400ms'))
        await page.locator('#menu').hover()
        await page.waitForFunction(() => {
          const style = getComputedStyle(document.querySelector('#menu .scroll-area-scrollbar'))
          return Number(style.opacity) > 0 && Number(style.opacity) < 1
        })
        await page.waitForFunction(
          () => getComputedStyle(document.querySelector('#menu .scroll-area-scrollbar')).opacity === '1',
        )
        await page.mouse.move(1, 1)
        await page.waitForFunction(() => {
          const style = getComputedStyle(document.querySelector('#menu .scroll-area-scrollbar'))
          return style.pointerEvents === 'none' && Number(style.opacity) > 0 && Number(style.opacity) < 1
        })
        await page.locator('#menu').hover()
        await page.waitForFunction(
          () => getComputedStyle(document.querySelector('#menu .scroll-area-scrollbar')).opacity === '1',
        )
        await page.emulateMedia({ reducedMotion: 'reduce' })
        try {
          await page.mouse.move(1, 1)
          await page.waitForSelector('#menu:not([data-scroll-visible])')
          assert.deepEqual(
            await track.evaluate((el) => [
              getComputedStyle(el).opacity,
              getComputedStyle(el).transitionDuration,
            ]),
            ['0', '0s'],
          )
          await page.locator('#menu').hover()
          assert.equal(await track.evaluate((el) => getComputedStyle(el).opacity), '1')
        } finally {
          await page.emulateMedia({ reducedMotion: 'no-preference' })
        }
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

      await run('uses hover without a visibility option or attribute', async () => {
        assert.equal(
          await page.locator('#menu').evaluate((root) => {
            const Class = window.coreui.ScrollArea
            Class.getOrCreateInstance(root).dispose()
            delete root.dataset.coreuiVisibility
            new Class(root)
            return root.dataset.scrollbarVisibility
          }),
          'hover',
        )
      })

      await run('scroll visibility ignores hover and focus and uses the HTML delay', async () => {
        const menu = page.locator('#menu')
        await menu.evaluate((root) => {
          const Class = window.coreui.ScrollArea
          Class.getOrCreateInstance(root).dispose()
          root.dataset.coreuiVisibility = 'scroll'
          root.dataset.coreuiAutoHideDelay = '150'
          new Class(root)
        })
        await menu.hover()
        const viewport = menu.locator('.scroll-area-viewport')
        await viewport.focus()
        assert.equal(await menu.getAttribute('data-scroll-visible'), null)
        await viewport.evaluate((el) => (el.scrollTop = 90))
        await page.waitForSelector('#menu[data-scrolling][data-scroll-visible]')
        await page.waitForSelector('#menu[data-scrolling]:not([data-scroll-visible])')
        assert.deepEqual(
          await menu.evaluate((root) => {
            const Class = window.coreui.ScrollArea
            Class.getOrCreateInstance(root).dispose()
            const area = new Class(root, { autoHideDelay: 0, visibility: 'auto' })
            const mode = root.dataset.scrollbarVisibility
            area.dispose()
            return [mode, root.hasAttribute('data-scrollbar-visibility'), root.dataset.coreuiVisibility]
          }),
          ['auto', false, 'scroll'],
        )
      })

      await run('always shows a full inert thumb without overflow', async () => {
        await page.emulateMedia({ reducedMotion: 'reduce' })
        try {
          assert.deepEqual(
            await page.locator('#menu').evaluate((root) => {
              const Class = window.coreui.ScrollArea
              Class.getOrCreateInstance(root).dispose()
              root.querySelector('ul').replaceChildren()
              const area = new Class(root, { visibility: 'always' })
              const track = root.querySelector('.scroll-area-scrollbar')
              const thumb = track.firstElementChild
              const result = [
                area.viewport.tabIndex,
                getComputedStyle(track).visibility,
                getComputedStyle(track).pointerEvents,
                thumb.clientHeight === track.clientHeight,
                track.clientHeight > 0,
              ]
              area.dispose()
              new Class(root, { visibility: 'auto' })
              return [
                ...result,
                getComputedStyle(root.querySelector('.scroll-area-scrollbar')).visibility,
              ]
            }),
            [-1, 'visible', 'none', true, true, 'hidden'],
          )
        } finally {
          await page.emulateMedia({ reducedMotion: 'no-preference' })
        }
      })

      await run('edge events cross the threshold once and rearm after content grows', async () => {
        assert.deepEqual(
          await page.locator('#menu').evaluate((root) => {
            const Class = window.coreui.ScrollArea
            Class.getOrCreateInstance(root).dispose()
            const events = []
            for (const name of ['edgeReached', 'edgeLeft'])
              root.addEventListener(name + '.coreui.scroll-area', (event) =>
                events.push(name + ':' + event.detail.edge),
              )
            const area = new Class(root, { overflowEdgeThreshold: 20 })
            const { viewport } = area
            viewport.scrollTop = 20
            area.update()
            const initial = events.length
            viewport.scrollTop = 21
            area.update()
            viewport.scrollTop = viewport.scrollHeight
            area.update()
            area.update()
            const content = viewport.firstElementChild
            content.append(...Array.from(content.children, (child) => child.cloneNode(true)))
            area.update()
            viewport.scrollTop = viewport.scrollHeight
            area.update()
            content.replaceChildren()
            area.update()
            return [initial, ...events]
          }),
          [0, 'edgeLeft:top', 'edgeReached:bottom', 'edgeLeft:bottom', 'edgeReached:bottom'],
        )
      })

      await run('recognizes rounded scroll limits at zoom in both directions', async () => {
        for (const dir of ['ltr', 'rtl']) {
          const result = await page.locator('#grid').evaluate((root, dir) => {
            const area = window.coreui.ScrollArea.getOrCreateInstance(root)
            const { viewport } = area
            root.dir = dir
            root.style.cssText = 'width: 200px; height: 200px; zoom: 1.25'
            const content = viewport.firstElementChild
            content.replaceChildren()
            content.style.cssText = 'display: block; min-width: 314px; height: 314px; padding: 0'
            viewport.scrollTo(0, 0)
            area.update()
            const events = []
            root.addEventListener('edgeReached.coreui.scroll-area', (event) =>
              events.push(event.detail.edge),
            )
            area.scrollToEdge('bottom', 'instant')
            area.scrollToEdge('end', 'instant')
            area.update()
            const progress = area.getScrollProgress()
            const reached = events.slice().sort()
            const overflow =
              root.hasAttribute('data-overflow-y-end') || root.hasAttribute('data-overflow-x-end')
            root.style.zoom = '1'
            viewport.scrollTop = viewport.scrollHeight - viewport.clientHeight - 2
            area.update()
            return [progress, reached, overflow, root.hasAttribute('data-overflow-y-end')]
          }, dir)
          assert.deepEqual(result, [{ x: 1, y: 1 }, ['bottom', 'end'], false, true])
        }
      })

      await run('keeps both ends distinct for a one pixel scroll range', async () => {
        assert.deepEqual(
          await page.locator('#menu').evaluate((root) => {
            const area = window.coreui.ScrollArea.getOrCreateInstance(root)
            const { viewport } = area
            const content = viewport.firstElementChild
            content.replaceChildren()
            content.style.cssText = 'padding: 0; height: ' + (viewport.clientHeight + 1) + 'px'
            area.update()
            const start = area.getScrollProgress().y
            area.scrollToEdge('bottom', 'instant')
            return [start, area.getScrollProgress().y]
          }),
          [0, 1],
        )
      })

      await run('reports logical RTL edges and stops notifications on disposal', async () => {
        assert.deepEqual(
          await page.locator('#grid').evaluate((root) => {
            const Class = window.coreui.ScrollArea
            Class.getOrCreateInstance(root).dispose()
            root.dir = 'rtl'
            const area = new Class(root)
            const events = []
            root.addEventListener('edgeReached.coreui.scroll-area', (event) =>
              events.push('reached:' + event.detail.edge),
            )
            root.addEventListener('edgeLeft.coreui.scroll-area', (event) => {
              events.push('left:' + event.detail.edge)
              if (event.detail.edge === 'top') area.dispose()
            })
            area.viewport.scrollLeft = -area.viewport.scrollWidth
            area.update()
            area.viewport.scrollLeft = 0
            area.update()
            area.viewport.scrollTop = area.viewport.scrollHeight
            area.update()
            return events
          }),
          ['left:start', 'reached:end', 'reached:start', 'left:end', 'left:top'],
        )
      })

      await run('keeps the scroll track visible throughout a paused drag', async () => {
        await page.locator('#menu').evaluate((root) => {
          const Class = window.coreui.ScrollArea
          Class.getOrCreateInstance(root).dispose()
          const area = new Class(root, { visibility: 'scroll', autoHideDelay: 200 })
          area.viewport.scrollTop = 70
        })
        await page.waitForSelector('#menu[data-scroll-visible]')
        const box = await page.locator('#menu .scroll-area-thumb').boundingBox()
        await page.mouse.move(box.x + 2, box.y + 2)
        await page.mouse.down()
        try {
          await page.waitForSelector('#menu[data-dragging]:not([data-scrolling])')
          assert.equal(await page.locator('#menu[data-scroll-visible]').count(), 1)
        } finally {
          await page.mouse.up()
        }
        await page.waitForSelector('#menu:not([data-scroll-visible])')
      })

      await run('clears edge history when a scrolled list stops overflowing', async () => {
        await page.locator('#menu').evaluate((root) => {
          window.edges = []
          for (const name of ['edgeReached', 'edgeLeft'])
            root.addEventListener(name + '.coreui.scroll-area', (event) =>
              edges.push(name + ':' + event.detail.edge),
            )
          const viewport = root.firstElementChild
          viewport.scrollTop = viewport.scrollHeight
        })
        await page.waitForFunction(() => edges.includes('edgeReached:bottom'))
        await page.locator('#menu .scroll-area-content').evaluate((el) => {
          el.replaceChildren()
          el.parentElement.dispatchEvent(new Event('scroll'))
        })
        await page.waitForSelector('#menu:not([data-overflow-y])')
        assert.deepEqual(await page.evaluate(() => edges), ['edgeLeft:top', 'edgeReached:bottom'])
      })

      await run('uses the new direction when scrolling in the same frame', async () => {
        const changes = await page.locator('#grid').evaluate(async (root) => {
          const area = window.coreui.ScrollArea.getOrCreateInstance(root)
          const view = area.viewport
          const frame = () => new Promise(requestAnimationFrame)
          view.scrollLeft = (view.scrollWidth - view.clientWidth) / 2
          area.update()
          await frame()
          const changes = []
          for (const name of ['edgeReached', 'edgeLeft']) {
            root.addEventListener(name + '.coreui.scroll-area', (event) =>
              changes.push(name + ':' + event.detail.edge),
            )
          }
          root.dir = 'rtl'
          view.scrollLeft = -view.scrollWidth
          await frame()
          await frame()
          return changes
        })
        assert.deepEqual(changes, ['edgeReached:end'])
      })

      await run(
        'reads progress and scrolls to logical edges without moving the other axis',
        async () => {
          for (const dir of ['ltr', 'rtl']) {
            const values = await page.locator('#grid').evaluate((root, dir) => {
              const area = window.coreui.ScrollArea.getOrCreateInstance(root)
              const view = area.viewport
              root.dir = dir
              area.setOverflowEdgeThreshold(10000)
              area.scrollToEdge('top', 'instant')
              area.scrollToEdge('start')
              const start = area.getScrollProgress()
              view.scrollLeft = ((dir === 'rtl' ? -1 : 1) * (view.scrollWidth - view.clientWidth)) / 2
              view.scrollTop = (view.scrollHeight - view.clientHeight) / 2
              const middle = area.getScrollProgress()
              area.scrollToEdge('end', 'instant')
              const end = area.getScrollProgress()
              const sign = Math.sign(view.scrollLeft)
              area.scrollToEdge('bottom')
              const bottom = area.getScrollProgress()
              area.scrollToEdge('start')
              const left = area.getScrollProgress()
              area.scrollToEdge('top')
              return [start, middle, end, sign, bottom, left, area.getScrollProgress()]
            }, dir)
            const [start, middle, end, sign, bottom, left, top] = values
            assert.deepEqual(start, { x: 0, y: 0 })
            assert.ok(Math.abs(middle.x - 0.5) < 0.01 && Math.abs(middle.y - 0.5) < 0.01)
            assert.deepEqual(end, { x: 1, y: middle.y })
            assert.equal(sign, dir === 'rtl' ? -1 : 1)
            assert.deepEqual(bottom, { x: 1, y: 1 })
            assert.deepEqual(left, { x: 0, y: 1 })
            assert.deepEqual(top, { x: 0, y: 0 })
          }
        },
      )

      await run('ignores inactive axes and validates edge commands', async () => {
        assert.deepEqual(
          await page.locator('#grid').evaluate((root) => {
            const area = window.coreui.ScrollArea.getOrCreateInstance(root)
            area.setOrientation('vertical')
            area.scrollToEdge('end')
            const x = area.viewport.scrollLeft
            area.setOrientation('horizontal')
            area.scrollToEdge('bottom')
            const y = area.viewport.scrollTop
            const errors = [['diagonal'], ['start', 'later']].map((args) => {
              try {
                area.scrollToEdge(...args)
                return false
              } catch (error) {
                return error instanceof TypeError
              }
            })
            area.dispose()
            area.scrollToEdge('end')
            area.setOrientation('both')
            return [
              x,
              y,
              ...errors,
              area.getScrollProgress(),
              area.viewport.scrollLeft,
              root.hasAttribute('data-scroll-area'),
            ]
          }),
          [0, 0, true, true, { x: 0, y: 0 }, 0, false],
        )
      })

      await run('applies thumb limits on both axes and rejects invalid changes atomically', async () => {
        assert.deepEqual(
          await page.locator('#grid').evaluate((root) => {
            const Class = window.coreui.ScrollArea
            Class.getOrCreateInstance(root).dispose()
            root.dataset.coreuiMinThumbSize = '12'
            root.dataset.coreuiMaxThumbSize = '18'
            const area = new Class(root)
            const lengths = () => [
              root.querySelector('[data-orientation="vertical"] .scroll-area-thumb').offsetHeight,
              root.querySelector('[data-orientation="horizontal"] .scroll-area-thumb').offsetWidth,
            ]
            const initial = lengths()
            area.setThumbSizeLimits(32, 32)
            const fixed = lengths()
            area.setMaxThumbSize(0)
            area.setMinThumbSize(44)
            const min = lengths().every((value) => value >= 44)
            area.setThumbSizeLimits(12, 18)
            const errors = [
              () => area.setMinThumbSize(50),
              () => area.setMaxThumbSize(-1),
              () => area.setThumbSizeLimits(2, 1),
              () => area.setOrientation('bad'),
              () => area.setScrollbarGutter('bad'),
              () => area.setVisibility('bad'),
              () => area.setAutoHideDelay(Infinity),
              () => area.setOverflowEdgeThreshold(-1),
            ].map((call) => {
              try {
                call()
                return false
              } catch (error) {
                return error instanceof TypeError
              }
            })
            return [initial, fixed, min, errors.every(Boolean), lengths()]
          }),
          [[18, 18], [32, 32], true, true, [18, 18]],
        )
      })

      await run('changes options in place without focus loss or synthetic edge events', async () => {
        assert.deepEqual(
          await page.locator('#menu').evaluate((root) => {
            const Class = window.coreui.ScrollArea
            const area = Class.getOrCreateInstance(root)
            const view = area.viewport
            view.focus()
            view.scrollTop = 36
            area.update()
            const changes = []
            for (const name of ['edgeReached', 'edgeLeft'])
              root.addEventListener(name + '.coreui.scroll-area', (event) =>
                changes.push(event.detail.edge),
              )
            area.setOverflowEdgeThreshold(40)
            const near = !root.hasAttribute('data-overflow-y-start')
            area.setOverflowEdgeThreshold(0)
            area.setScrollbarGutter('stable')
            area.setOrientation('both')
            area.setOrientation('vertical')
            area.setVisibility('hover')
            const hover = root.dataset.scrollbarVisibility
            area.setVisibility('auto')
            return [
              near,
              changes,
              hover,
              root.dataset.scrollbarVisibility,
              root.dataset.scrollbarGutter,
              root.querySelectorAll('.scroll-area-scrollbar').length,
              view === document.activeElement,
              view.scrollTop,
              area === Class.getOrCreateInstance(root),
              area.viewport === view,
            ]
          }),
          [true, [], 'hover', 'auto', 'stable', 1, true, 36, true, true],
        )
      })

      await run(
        'keeps track clicks independent of dragging and cancels capture on disable',
        async () => {
          const position = () =>
            page.locator('#menu .scroll-area-viewport').evaluate((el) => el.scrollTop)
          await page.locator('#menu').evaluate((root) => {
            const Class = window.coreui.ScrollArea
            Class.getOrCreateInstance(root).dispose()
            root.dataset.coreuiThumbDrag = 'false'
            root.dataset.coreuiTrackClick = 'false'
            window.area = new Class(root, { trackClick: true })
          })
          const selector = '#menu .scroll-area-thumb'
          const track = await page.locator('#menu .scroll-area-scrollbar').boundingBox()
          const click = () => page.mouse.click(track.x + track.width / 2, track.y + track.height - 4)
          await drag(page, selector, 0, 45)
          assert.equal(await position(), 0)
          await click()
          assert.ok((await position()) > 0)
          await page.evaluate(() => {
            area.scrollToEdge('top')
            area.enableThumbDrag()
            area.disableTrackClick()
          })
          await click()
          assert.equal(await position(), 0)
          await drag(page, selector, 0, 45)
          assert.ok((await position()) > 0)
          const box = await page.locator(selector).boundingBox()
          await page.mouse.move(box.x + 2, box.y + 2)
          await page.mouse.down()
          try {
            await page.waitForSelector('#menu[data-dragging]')
            const before = await position()
            await page.evaluate(() => area.disableThumbDrag())
            await page.mouse.move(box.x + 2, box.y + 52)
            assert.equal(await position(), before)
            assert.equal(await page.locator('#menu[data-dragging]').count(), 0)
          } finally {
            await page.mouse.up()
          }
          await page.evaluate(() => {
            area.enableTrackClick()
            area.scrollToEdge('top')
          })
          await click()
          assert.ok((await position()) > 0)
        },
      )

      await run('updates the hide delay and switches hover listeners in place', async () => {
        await page.mouse.move(1, 1)
        await page.locator('#menu').evaluate((root) => {
          window.area = window.coreui.ScrollArea.getOrCreateInstance(root)
          area.setVisibility('scroll')
          area.setAutoHideDelay(10000)
          area.scrollToEdge('bottom')
        })
        await page.waitForSelector('#menu[data-scroll-visible]')
        await page.evaluate(() => area.setAutoHideDelay(0))
        await page.waitForSelector('#menu:not([data-scroll-visible])')
        await page.locator('#menu').hover()
        assert.equal(await page.locator('#menu[data-scroll-visible]').count(), 0)
        await page.evaluate(() => area.setVisibility('hover'))
        await page.waitForSelector('#menu[data-scroll-visible]')
        await page.mouse.move(1, 1)
        await page.waitForSelector('#menu:not([data-scroll-visible])')
      })

      await run('drops pending edges when a listener disables the axis', async () => {
        assert.deepEqual(
          await page.locator('#grid').evaluate((root) => {
            const events = []
            const area = window.coreui.ScrollArea.getOrCreateInstance(root)
            root.addEventListener('edgeLeft.coreui.scroll-area', (event) => {
              events.push(event.detail.edge)
              area.setOrientation('horizontal')
            })
            root.addEventListener('edgeReached.coreui.scroll-area', (event) =>
              events.push(event.detail.edge),
            )
            area.scrollToEdge('bottom')
            area.update()
            return [events, area.getScrollProgress()]
          }),
          [['top'], { x: 0, y: 0 }],
        )
      })

      await run('reads HTML interaction flags and honors code overrides', async () => {
        const menu = page.locator('#menu')
        await menu.evaluate((root) => {
          const Class = window.coreui.ScrollArea
          Class.getOrCreateInstance(root).dispose()
          root.dataset.coreuiTrackClick = 'false'
          root.dataset.coreuiThumbDrag = 'false'
          window.area = new Class(root, { thumbDrag: true })
        })
        const track = await menu.locator('.scroll-area-scrollbar').boundingBox()
        await page.mouse.click(track.x + 4, track.y + track.height - 4)
        assert.equal(await page.evaluate(() => area.viewport.scrollTop), 0)
        await drag(page, '#menu .scroll-area-thumb', 0, 50)
        assert.ok((await page.evaluate(() => area.viewport.scrollTop)) > 0)
        assert.deepEqual(
          await menu.evaluate((root) => {
            area.dispose()
            const Class = window.coreui.ScrollArea
            return [
              ['coreuiTrackClick', 'yes'],
              ['coreuiThumbDrag', ''],
              ['coreuiMinThumbSize', '-1'],
              ['coreuiMaxThumbSize', ' '],
            ].map(([key, value]) => {
              root.dataset[key] = value
              try {
                new Class(root)
                return false
              } catch (error) {
                return error instanceof TypeError && !root.hasAttribute('data-scroll-area')
              } finally {
                delete root.dataset[key]
              }
            })
          }),
          [true, true, true, true],
        )
      })

      await run('preserves pending edges across visibility and thumb changes', async () => {
        await page.locator('#menu').evaluate((root) => {
          const area = window.coreui.ScrollArea.getOrCreateInstance(root)
          window.edges = []
          root.addEventListener('edgeLeft.coreui.scroll-area', (event) => {
            edges.push('left:' + event.detail.edge)
            area.setMaxThumbSize(48)
            edges.push('updated')
          })
          root.addEventListener('edgeReached.coreui.scroll-area', (event) =>
            edges.push('reached:' + event.detail.edge),
          )
          area.scrollToEdge('bottom', 'instant')
          area.setVisibility('always')
        })
        await page.waitForFunction(() => edges.includes('reached:bottom'))
        assert.deepEqual(await page.evaluate(() => edges), ['left:top', 'updated', 'reached:bottom'])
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
          const next = new Class(root, { orientation: 'horizontal', visibility: 'auto' })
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
          await page.locator('#menu').evaluate((root) => {
            const Class = window.coreui.ScrollArea
            Class.getOrCreateInstance(root).dispose()
            new Class(root, { orientation: 'vertical', scrollbarGutter: 'stable' })
          })
          await page.emulateMedia({ forcedColors: 'active' })
          assert.equal(
            await page
              .locator('#menu')
              .evaluate((root) => getComputedStyle(root.firstElementChild).marginInlineEnd),
            '0px',
          )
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
