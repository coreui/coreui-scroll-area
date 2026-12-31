import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { engines, launch } from '../../../tests/engines.mjs'

const dist = (file) => readFile(new URL('../dist/' + file, import.meta.url), 'utf8')
const styles = await dist('styles.css')
const script = await dist('coreui-scroll-area.min.js')
const rows = Array.from(
  { length: 20 },
  (_, i) => `<p style="margin:0;height:20px">Row ${i + 1}</p>`,
).join('')

for (const name of engines) {
  test(name, { timeout: 60000 }, async (t) => {
    const browser = await launch(name)
    try {
      const page = await browser.newPage({ viewport: { width: 800, height: 600 } })
      page.setDefaultTimeout(3500)
      const errors = []
      page.on('pageerror', (error) => errors.push(error.message))
      const run = (title, { before = '', after = '', html }, fn) =>
        t.test(title, async () => {
          await page.goto('about:blank')
          await page.setContent(
            `<!doctype html><style>${before}</style><style>${styles}</style><style>${after}</style>${html}`,
          )
          await page.addScriptTag({ content: script })
          await fn()
          assert.deepEqual(errors.splice(0), [])
        })

      await run(
        'builds the viewport and the content in a plain div and puts it back on dispose',
        { html: `<div id="host" style="height: 100px;">Intro<!--note-->${rows}</div>` },
        async () => {
          assert.deepEqual(
            await page.evaluate(() => {
              const host = document.querySelector('#host')
              const before = host.outerHTML
              const nodes = [...host.childNodes]
              let clicks = 0
              host.querySelector('p').addEventListener('click', () => clicks++)
              const area = new coreui.ScrollArea(host)
              const { viewport, content } = area
              host.querySelector('p').click()
              const started = [
                host.className,
                viewport.parentElement === host,
                viewport.className,
                content.parentElement === viewport,
                content.className,
                nodes.every((node, i) => content.childNodes[i] === node),
                viewport.scrollHeight > viewport.clientHeight,
                host.hasAttribute('data-overflow-y'),
                viewport.tabIndex,
                viewport.hasAttribute('role'),
                clicks,
              ]
              area.dispose()
              area.dispose()
              const same = nodes.every((node, i) => host.childNodes[i] === node)
              return [started, same, host.outerHTML === before]
            }),
            [
              [
                'scroll-area',
                true,
                'scroll-area-viewport',
                true,
                'scroll-area-content',
                true,
                true,
                true,
                0,
                false,
                1,
              ],
              true,
              true,
            ],
          )
        },
      )

      await run(
        'keeps the class of the author and content added while running',
        { html: `<div id="host" class="scroll-area feed" style="height:100px">${rows}</div>` },
        async () => {
          assert.deepEqual(
            await page.evaluate(() => {
              const host = document.querySelector('#host')
              const area = new coreui.ScrollArea(host)
              area.content.prepend(Object.assign(document.createElement('p'), { id: 'first' }))
              area.content.append(Object.assign(document.createElement('p'), { id: 'last' }))
              area.dispose()
              const again = new coreui.ScrollArea(host)
              const restarted = again.content.childElementCount
              again.dispose()
              return [
                host.className,
                host.firstElementChild.id,
                host.lastElementChild.id,
                host.childElementCount,
                restarted,
              ]
            }),
            ['scroll-area feed', 'first', 'last', 22, 22],
          )
        },
      )

      await run(
        'adds a missing root class to markup of the author without moving it',
        {
          html: `<div id="host" style="height: 100px;"><div class="scroll-area-viewport"><ul class="scroll-area-content"><li>${rows}</li></ul></div></div>`,
        },
        async () => {
          assert.deepEqual(
            await page.evaluate(() => {
              const host = document.querySelector('#host')
              const before = host.outerHTML
              const [viewport, content] = [host.firstElementChild, host.querySelector('ul')]
              const area = new coreui.ScrollArea(host)
              const same = area.viewport === viewport && area.content === content
              const className = host.className
              area.dispose()
              return [same, className, host.outerHTML === before]
            }),
            [true, 'scroll-area', true],
          )
        },
      )

      await run(
        'keeps focus and the scroll position at start and on dispose',
        {
          before: '#host { height: 100px; overflow: auto; scroll-behavior: smooth }',
          html: `<div id="host"><button id="button">Save</button>${rows}</div>
            <div id="named" tabindex="0" aria-label="Log" style="height:100px;overflow:auto">${rows}</div>`,
        },
        async () => {
          assert.deepEqual(
            await page.evaluate(() => {
              const host = document.querySelector('#host')
              const button = document.querySelector('#button')
              button.focus()
              host.scrollTop = 0
              host.scrollTo({ top: 50, behavior: 'instant' })
              const area = new coreui.ScrollArea(host)
              const started = [document.activeElement.id, area.viewport.scrollTop, host.scrollTop]
              area.viewport.scrollTop = 70
              area.dispose()
              const stopped = [document.activeElement.id, host.scrollTop]
              const named = document.querySelector('#named')
              named.focus()
              const other = new coreui.ScrollArea(named)
              const moved = document.activeElement === other.viewport
              other.dispose()
              return [started, stopped, moved, document.activeElement.id]
            }),
            [['button', 50, 0], ['button', 70], true, 'named'],
          )
        },
      )

      await run(
        'moves the accessible name and the tab stop to the viewport and gives them back',
        {
          html: `<h2 id="title">Orders</h2>
            <div id="label" aria-label="Recent orders" tabindex="0" style="height:100px">${rows}</div>
            <div id="reference" aria-labelledby="title" tabindex="-1" style="height:100px">${rows}</div>
            <div id="blank" aria-label=" " style="height:100px">${rows}</div>
            <div id="unnamed" tabindex="0" style="height:100px">${rows}</div>`,
        },
        async () => {
          assert.deepEqual(
            await page.evaluate(() =>
              ['label', 'reference', 'blank', 'unnamed'].map((id) => {
                const host = document.getElementById(id)
                const read = (element) =>
                  ['role', 'aria-label', 'aria-labelledby', 'tabindex'].map((name) =>
                    element.getAttribute(name),
                  )
                const before = read(host)
                const area = new coreui.ScrollArea(host)
                const during = [read(host), read(area.viewport)]
                area.dispose()
                return [during, read(host).join() === before.join()]
              }),
            ),
            [
              [[Array(4).fill(null), ['group', 'Recent orders', null, '0']], true],
              [[Array(4).fill(null), ['group', null, 'title', '-1']], true],
              [[Array(4).fill(null), [null, ' ', null, '0']], true],
              [[Array(4).fill(null), [null, null, null, '0']], true],
            ],
          )
        },
      )

      await run(
        'throws before any change on hosts it cannot rebuild and on incomplete markup',
        {
          html: `<ul><li>Item</li></ul><nav>Menu</nav><div role="listbox">Options</div>
            <div contenteditable="true">Text</div>
            <div class="scroll-area"><div class="scroll-area-content">Text</div></div>
            <div class="scroll-area"><div class="scroll-area-viewport">Text</div></div>
            <div class="scroll-area"><div class="scroll-area-viewport"><div class="scroll-area-content"></div></div><p></p></div>`,
        },
        async () => {
          assert.deepEqual(
            await page.evaluate(() =>
              [...document.body.children]
                .filter((host) => host.localName !== 'script')
                .map((host) => {
                  const before = host.outerHTML
                  try {
                    new coreui.ScrollArea(host)
                    return 'started'
                  } catch (error) {
                    return [
                      error instanceof TypeError && host.outerHTML === before,
                      error.message.includes('plain <div>'),
                    ]
                  }
                }),
            ),
            [
              [true, true],
              [true, true],
              [true, true],
              [true, true],
              [true, false],
              [true, false],
              [true, false],
            ],
          )
          assert.equal(
            await page.evaluate(() => {
              const host = document.createElement('div')
              host.append('Text')
              try {
                new coreui.ScrollArea(host, { minThumbSize: -1 })
              } catch {
                return host.outerHTML
              }
            }),
            '<div>Text</div>',
          )
        },
      )

      await run(
        'does not take a nested area for its own viewport',
        {
          html: `<div id="outer" style="height:100px"><div class="scroll-area" style="height:60px">
            <div class="scroll-area-viewport"><div class="scroll-area-content">${rows}</div></div></div>${rows}</div>`,
        },
        async () => {
          assert.deepEqual(
            await page.evaluate(() => {
              const outer = document.querySelector('#outer')
              const nested = outer.querySelector('.scroll-area')
              const inner = new coreui.ScrollArea(nested)
              const area = new coreui.ScrollArea(outer)
              const inside = nested.parentElement === area.content
              area.dispose()
              return [inside, nested.parentElement === outer, inner.viewport.parentElement === nested]
            }),
            [true, true, true],
          )
        },
      )

      await run(
        'leaves children the page put in the root after the generated viewport was replaced',
        { html: `<div id="host" style="height:100px">${rows}</div>` },
        async () => {
          assert.equal(
            await page.evaluate(() => {
              const host = document.querySelector('#host')
              const area = new coreui.ScrollArea(host)
              host.innerHTML = '<p>New</p>'
              area.dispose()
              return host.innerHTML
            }),
            '<p>New</p>',
          )
        },
      )

      await run(
        'starts marked elements from the script',
        {
          html: `<div id="host" data-coreui-scroll-area data-coreui-orientation="vertical" style="height:100px">${rows}</div>`,
        },
        async () => {
          await page.waitForSelector('#host.scroll-area[data-overflow-y] > .scroll-area-viewport')
        },
      )

      if (name !== 'webkit')
        await run(
          'does not reload a frame',
          { html: `<div id="host" style="height:100px"><iframe srcdoc="Frame"></iframe>${rows}</div>` },
          async () => {
            await page.waitForFunction(
              () => document.querySelector('iframe').contentDocument?.readyState === 'complete',
            )
            assert.equal(
              await page.evaluate(async () => {
                const frame = document.querySelector('iframe')
                frame.contentWindow.kept = true
                const area = new coreui.ScrollArea(document.querySelector('#host'))
                const started = frame.contentWindow.kept
                area.dispose()
                return started && frame.contentWindow.kept
              }),
              true,
            )
          },
        )

      const layouts = {
        'flex row': 'display:flex;gap:10px',
        'centered flex row': 'display:flex;align-items:center;justify-content:center',
        'flex column': 'display:flex;flex-direction:column;align-items:flex-start',
        'wrapping flex row': 'display:flex !important;flex-wrap:wrap !important',
        'two-column grid': 'display:grid;grid-template-columns:1fr 1fr;gap:10px;place-items:center',
      }
      for (const order of ['before', 'after'])
        for (const size of ['height', 'max-height'])
          await run(
            `fills a root with its own layout, ${size}, page styles ${order} the stylesheet`,
            {
              [order]:
                `.box { width: 300px; ${size}: 100px }` +
                Object.values(layouts)
                  .map((css, i) => `.l${i}{${css}}`)
                  .join(''),
              html: Object.keys(layouts)
                .map((_, i) => `<div class="box l${i}">${rows}</div>`)
                .join(''),
            },
            async () => {
              assert.deepEqual(
                await page.evaluate(() =>
                  [...document.querySelectorAll('.box')].map((host) => {
                    const { viewport } = new coreui.ScrollArea(host)
                    return [viewport.offsetWidth, viewport.offsetHeight, viewport.scrollHeight]
                  }),
                ),
                Object.keys(layouts).map(() => [300, 100, 400]),
              )
            },
          )

      await run(
        'scrolls in a block root with a height',
        {
          after: '.box { display: block; width: 300px; height: 100px }',
          html: `<div class="box">${rows}</div>`,
        },
        async () => {
          assert.deepEqual(
            await page.evaluate(() => {
              const { viewport } = new coreui.ScrollArea(document.querySelector('.box'))
              return [viewport.offsetWidth, viewport.offsetHeight, viewport.scrollHeight]
            }),
            [300, 100, 400],
          )
        },
      )

      await run(
        'keeps the root layout over type selectors and earlier classes',
        {
          before: '.early { display: block; position: static; max-height: 100px }',
          after: 'section { display: block }',
          html: ['early', '']
            .map(
              (name) => `<section class="scroll-area ${name}" style="max-height:100px">
                <div class="scroll-area-viewport"><div class="scroll-area-content">${rows}</div></div></section>`,
            )
            .join(''),
        },
        async () => {
          assert.deepEqual(
            await page.evaluate(() =>
              [...document.querySelectorAll('section')].map((root) => {
                const { viewport } = new coreui.ScrollArea(root)
                return [getComputedStyle(root).position, viewport.offsetHeight, viewport.scrollHeight]
              }),
            ),
            [
              ['relative', 100, 400],
              ['relative', 100, 400],
            ],
          )
        },
      )

      await run(
        'keeps hidden roots and closed popovers out of view before start, while running and after dispose',
        {
          html: ['hidden', 'popover']
            .flatMap((state) =>
              [
                'data-coreui-visibility="auto"',
                'data-coreui-orientation="both" class="scroll-area"',
              ].map((attributes) => `<div ${state} ${attributes} style="height:100px">${rows}</div>`),
            )
            .join(''),
        },
        async () => {
          assert.deepEqual(
            await page.evaluate(() =>
              [...document.querySelectorAll('div[hidden], div[popover]')].map((host) => {
                const display = () => getComputedStyle(host).display
                host.toggleAttribute('data-coreui-scroll-area', true)
                const before = display()
                const area = new coreui.ScrollArea(host)
                const during = display()
                let open
                if (host.popover) {
                  host.showPopover()
                  open = [getComputedStyle(host).position, area.viewport.offsetHeight]
                  host.hidePopover()
                }
                const closed = display()
                area.dispose()
                return [before, during, closed, display(), open ?? null]
              }),
            ),
            [
              ['none', 'none', 'none', 'none', null],
              ['none', 'none', 'none', 'none', null],
              ['none', 'none', 'none', 'none', ['fixed', 100]],
              ['none', 'none', 'none', 'none', ['fixed', 100]],
            ],
          )
        },
      )

      await t.test('scrolls natively before start and after dispose', async () => {
        await page.goto('about:blank')
        await page.setContent(
          `<!doctype html><style>${styles}</style>
            <div class="scroll-area" style="height:100px">${rows}</div>
            <div data-coreui-scroll-area style="height:100px">${rows}</div>`,
        )
        const native = () =>
          page.evaluate(() =>
            [...document.querySelectorAll('body > div')].map((host) => {
              const { overflowY, display } = getComputedStyle(host)
              return [overflowY, display, host.scrollHeight, host.firstElementChild.offsetHeight]
            }),
          )
        const expected = Array(2).fill(['auto', 'block', 400, 20])
        assert.deepEqual(await native(), expected)
        await page.addScriptTag({ content: script })
        assert.deepEqual(
          await page.evaluate(() =>
            [...document.querySelectorAll('body > div')].map((host) => {
              const area = coreui.ScrollArea.getOrCreateInstance(host)
              const { overflowY } = getComputedStyle(host)
              area.dispose()
              return overflowY
            }),
          ),
          ['visible', 'visible'],
        )
        assert.deepEqual(await native(), expected)
        assert.deepEqual(errors.splice(0), [])
      })

      await run(
        'hides the scrollbar of a root that always shows one',
        { html: `<div id="host" style="height:100px;overflow-y:scroll">${rows}</div>` },
        async () => {
          assert.deepEqual(
            await page.evaluate(() => {
              const host = document.querySelector('#host')
              new coreui.ScrollArea(host)
              return [
                getComputedStyle(host).scrollbarWidth,
                getComputedStyle(host, '::-webkit-scrollbar').display,
              ]
            }),
            ['none', name === 'firefox' ? '' : 'none'],
          )
        },
      )

      await run(
        'scrolls to positioned controls inside the content',
        {
          html: `<div id="host" style="height:100px">${Array.from(
            { length: 40 },
            (_, i) =>
              `<div style="height:20px"><input id="c${i}" type="checkbox" style="position:absolute;opacity:0"><label for="c${i}">Filter</label></div>`,
          ).join('')}</div>`,
        },
        async () => {
          await page.evaluate(() => {
            window.area = new coreui.ScrollArea(document.querySelector('#host'))
            document.querySelector('#c39').focus()
          })
          await page.waitForFunction(() => area.viewport.scrollTop > 0)
          assert.equal(
            await page.evaluate(() => {
              const { scrollHeight, clientHeight } = document.documentElement
              return scrollHeight === clientHeight
            }),
            true,
          )
        },
      )

      await run(
        'keeps focus in a shadow tree and the offset of a nested scroller',
        {
          html: `<div id="host" style="height:100px"><div id="field"></div>
            <div id="nested" style="height:60px;overflow:auto">${rows}</div>${rows}</div>`,
        },
        async () => {
          assert.deepEqual(
            await page.evaluate(() => {
              const shadow = document.querySelector('#field').attachShadow({ mode: 'open' })
              shadow.innerHTML = '<input>'
              shadow.firstChild.focus()
              const nested = document.querySelector('#nested')
              nested.scrollTop = 90
              const read = () => [shadow.activeElement?.localName, nested.scrollTop]
              const area = new coreui.ScrollArea(document.querySelector('#host'))
              const started = read()
              area.dispose()
              return [started, read()]
            }),
            [
              ['input', 90],
              ['input', 90],
            ],
          )
        },
      )
    } finally {
      await browser.close()
    }
  })
}
