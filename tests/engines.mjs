import { release } from 'node:os'
import * as playwright from 'playwright'

export const engines = process.env.BROWSERS?.split(',') ?? ['chromium', 'firefox', 'webkit']

export async function launch(name) {
  const driver =
    name === 'webkit' && process.platform === 'darwin' && release().startsWith('23.')
      ? await import('playwright-core-mac14')
      : playwright
  return driver[name].launch({ timeout: 10000 })
}
