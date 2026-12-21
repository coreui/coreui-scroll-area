import assert from 'node:assert/strict'
import { engines, launch } from '../tests/engines.mjs'
import { serve } from './docs-preview.mjs'

setTimeout(() => process.exit(2), 180000).unref()

const routes = [
  'getting-started/introduction',
  'getting-started/installation',
  'getting-started/quickstart',
  'getting-started/playground',
  'guides/orientation',
  'guides/scroll-position',
  'guides/rtl',
  'guides/accessibility',
  'guides/customizing',
  'api/scroll-area',
]

async function check(page, url, route) {
  const response = await page.goto(url, { timeout: 10000 })
  assert.equal(response.status(), 200, url)
  await page.waitForSelector('h1')
  if (route === 'getting-started/introduction') {
    await page.click('.docs-sidebar-framework button')
    const links = await page
      .locator('.docs-sidebar-framework a:visible')
      .evaluateAll((anchors) => anchors.map((a) => a.href))
    assert.equal(links.length, 3)
    for (const link of links) assert.equal(new URL(link).origin, new URL(url).origin)
    await page.click('.docs-sidebar-framework button')
  }
  if (route === 'api/scroll-area') {
    await page.waitForSelector('.table-api')
    const api = await page.locator('.table-api').allTextContents()
    for (const entry of [
      'getScrollProgress',
      'scrollToEdge',
      'thumbDrag',
      'trackClick',
      'minThumbSize',
      'maxThumbSize',
    ])
      assert.ok(api.join(' ').includes(entry), entry + ' ' + url)
    return
  }
  if (route === 'getting-started/installation' || route === 'guides/accessibility') return
  const examples = page.locator('.docs-example')
  const count = route === 'guides/orientation' ? 2 : 1
  assert.equal(await examples.count(), count, url)
  for (let i = 0; i < count; i++) {
    const demo = examples.nth(i)
    await demo.scrollIntoViewIfNeeded()
    const area = demo.locator('.scroll-area')
    await demo.locator(i === 1 ? '[data-overflow-x]' : '[data-overflow-y]').waitFor()
    if (count === 2) await demo.locator('[data-overflow-x]').waitFor()
    const size = await area.evaluate((el) =>
      getComputedStyle(el).getPropertyValue('--cui-scroll-area-size').trim(),
    )
    assert.equal(size, route === 'guides/customizing' ? '9px' : '6px', url)
    if (route === 'guides/rtl') await demo.locator('[data-scroll-rtl]').waitFor()
    if (route === 'getting-started/playground') {
      const mode = demo.getByLabel('Visibility')
      await demo.getByLabel('Hide delay').selectOption('300')
      await mode.selectOption('scroll')
      await demo.locator('[data-scrollbar-visibility="scroll"]').waitFor()
      await demo.locator('.scroll-area-viewport').evaluate((el) => (el.scrollTop = 42))
      await demo.locator('[data-scroll-visible][data-scrolling]').waitFor()
      await page.waitForFunction(() =>
        document.querySelector('.docs-example [data-scrolling]:not([data-scroll-visible])'),
      )
      await mode.selectOption('always')
      await demo.getByRole('button', { name: 'Short list' }).click()
      await demo
        .locator('[data-scrollbar-visibility="always"]:not([data-overflow-y]) .scroll-area-thumb')
        .waitFor()
      await mode.selectOption('auto')
      await demo.locator('.scroll-area-thumb').waitFor({ state: 'hidden' })
      await demo.getByRole('button', { name: 'Reset' }).click()
      await demo.locator('[data-overflow-y]').waitFor()
      const length = demo.getByLabel('Thumb length')
      await length.selectOption('48')
      await page.waitForFunction(
        () => document.querySelector('.docs-example .scroll-area-thumb')?.offsetHeight === 48,
      )
      await demo.getByLabel('Drag thumb').uncheck()
      await demo.getByLabel('Click track').uncheck()
      const track = demo.locator('.scroll-area-scrollbar')
      await track.click({ position: { x: 4, y: 120 } })
      assert.equal(await area.locator('.scroll-area-viewport').evaluate((el) => el.scrollTop), 0)
      await demo.getByLabel('Click track').check()
      await track.click({ position: { x: 4, y: 120 } })
      await page.waitForFunction(
        () => document.querySelector('.docs-example .scroll-area-viewport').scrollTop > 0,
      )
      await demo.getByLabel('Reserve space').check()
      await demo.locator('[data-scrollbar-gutter="stable"]').waitFor()
      await demo.getByLabel('RTL').check()
      await demo.locator('[data-scroll-rtl]').waitFor()
      await demo.getByLabel('RTL').uncheck()
      await demo.locator('.scroll-area:not([data-scroll-rtl])').waitFor()
      const ninth = area.locator('li').nth(8)
      await demo.getByRole('button', { name: 'Add item' }).click()
      await ninth.waitFor()
      await demo.getByRole('button', { name: 'Reset' }).click()
      await ninth.waitFor({ state: 'detached' })
      assert.equal(await area.locator('li').count(), 8)
    }
    if (route === 'guides/customizing') {
      const viewport = area.locator('.scroll-area-viewport')
      await demo.locator('[data-overflow-y-end]:not([data-overflow-y-start])').waitFor()
      await viewport.evaluate((el) => (el.scrollTop = el.scrollHeight))
      await demo.locator('[data-overflow-y-start]:not([data-overflow-y-end])').waitFor()
      assert.notEqual(await viewport.evaluate((el) => getComputedStyle(el).boxShadow), 'none')
    }
    if (route === 'guides/scroll-position') {
      const viewport = area.locator('.scroll-area-viewport')
      await viewport.evaluate((el) => (el.scrollTop = 70))
      await demo.getByText('70 px', { exact: true }).waitFor()
      await demo.getByRole('button', { name: 'Back to top' }).click()
      await demo.getByText('0 px', { exact: true }).waitFor()
      await demo.getByText('0%', { exact: true }).waitFor()
      assert.equal(await viewport.evaluate((el) => el.scrollTop), 0)
      assert.equal(await area.locator('li').count(), 10)
      for (const count of [20, 30, 40, 50]) {
        await demo.locator('[data-overflow-y-end]').waitFor()
        await demo.getByRole('button', { name: 'Go to bottom' }).click()
        await demo.getByText(count + ' of 50', { exact: true }).waitFor()
        assert.equal(await area.locator('li').count(), count)
      }
      await demo.locator('[data-overflow-y-end]').waitFor()
      await viewport.evaluate((el) => (el.scrollTop = el.scrollHeight))
      await demo.locator('.scroll-area:not([data-overflow-y-end])').waitFor()
      await demo.getByText('100%', { exact: true }).waitFor()
      assert.equal(await area.locator('li').count(), 50)
    }
  }
}

const server = await serve(0)
try {
  const base = 'http://127.0.0.1:' + server.httpServer.address().port + '/scroll-area/'
  for (const name of engines) {
    const browser = await launch(name)
    try {
      const page = await browser.newPage()
      page.setDefaultTimeout(5000)
      const errors = []
      page.on('pageerror', (error) => errors.push(error.message))
      page.on('console', (message) => {
        if (message.text().includes('[astro-island] Error hydrating')) errors.push(message.text())
      })
      for (const framework of ['', 'react/', 'vue/', 'angular/']) {
        for (const route of routes) {
          const url = base + framework + 'docs/' + route + '/'
          console.log(name, url)
          await check(page, url, route)
          assert.deepEqual(errors, [], url)
        }
      }
    } finally {
      await browser.close()
    }
  }
} finally {
  await server.close()
}
