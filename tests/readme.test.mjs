import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'

const read = (path) => readFile(new URL(`../packages/scroll-area/${path}`, import.meta.url), 'utf8')

test('the README loads the current version from the CDN', async () => {
  const { version } = JSON.parse(await read('package.json'))
  const versions = [...(await read('README.md')).matchAll(/npm\/@coreui\/scroll-area@([^/]*)\//g)].map(
    (match) => match[1],
  )
  assert.deepEqual(versions, [version, version])
})
