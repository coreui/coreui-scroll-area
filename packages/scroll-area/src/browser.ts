import { ScrollArea } from './index.js'

const host = window as Window & { coreui?: { ScrollArea?: typeof ScrollArea } }
const coreui = (host.coreui ??= {})
coreui.ScrollArea = ScrollArea

function init() {
  for (const root of document.querySelectorAll<HTMLElement>('[data-coreui-scroll-area]')) {
    try {
      ScrollArea.getOrCreateInstance(root)
    } catch (error) {
      console.error(error, root)
    }
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init, { once: true })
} else {
  init()
}
