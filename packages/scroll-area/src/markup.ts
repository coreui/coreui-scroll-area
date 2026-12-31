export interface Markup {
  viewport: HTMLElement
  content: HTMLElement
  restore: () => void
}

const structure = '.scroll-area > .scroll-area-viewport > .scroll-area-content'

function readMarkup(root: HTMLElement): Pick<Markup, 'viewport' | 'content'> | undefined {
  const children = [...root.children]
  const viewport = children.find((child) => child.classList.contains('scroll-area-viewport'))
  if (!viewport) {
    if (children.some((child) => child.classList.contains('scroll-area-content')))
      throw new TypeError('Expected ' + structure)
    if (root.localName !== 'div' || root.hasAttribute('role') || root.isContentEditable)
      throw new TypeError(
        'ScrollArea adds its markup only to a plain <div>. Put this element inside one or write ' +
          structure,
      )
    return
  }
  const content = viewport.firstElementChild
  if (
    !content?.classList.contains('scroll-area-content') ||
    children.length !== 1 ||
    viewport.childElementCount !== 1 ||
    !(viewport instanceof root.ownerDocument.defaultView!.HTMLElement)
  )
    throw new TypeError('Expected ' + structure)
  return { viewport, content: content as HTMLElement }
}

function move(node: ChildNode, parent: Element, before: Element | null): void {
  const { moveBefore = parent.insertBefore } = parent as Partial<ParentNode> & Element
  moveBefore.call(parent, node, before)
}

function unwrap(element: Element): void {
  const parent = element.parentElement
  if (!parent) return
  while (element.firstChild) move(element.firstChild, parent, element)
  element.remove()
}

function focused(tree: Document | ShadowRoot): Element | null {
  const active = tree.activeElement
  return active?.shadowRoot?.activeElement ? focused(active.shadowRoot) : active
}

function keepPosition(from: HTMLElement, to: HTMLElement, change: () => void): void {
  const tree = from.getRootNode() as Document | ShadowRoot
  const active = focused(tree)
  const { moveBefore } = from as Partial<ParentNode>
  const inside = moveBefore ? [] : from.querySelectorAll('*')
  const offsets = [from, ...inside]
    .map((element) => ({ element, left: element.scrollLeft, top: element.scrollTop }))
    .filter(({ left, top }) => left || top)
  change()
  for (const { element, left, top } of offsets)
    (element === from ? to : element).scrollTo({ left, top, behavior: 'instant' })
  const target = active === from ? to : active
  if (target && target !== focused(tree)) (target as HTMLElement).focus({ preventScroll: true })
}

function generateMarkup(root: HTMLElement): Markup {
  const viewport = root.ownerDocument.createElement('div')
  const content = root.ownerDocument.createElement('div')
  const attributes = ['aria-label', 'aria-labelledby', 'tabindex']
    .filter((name) => root.hasAttribute(name))
    .map((name) => [name, root.getAttribute(name)!] as const)
  viewport.className = 'scroll-area-viewport'
  viewport.style.position = 'relative'
  content.className = 'scroll-area-content'
  viewport.append(content)
  if (attributes.some(([name, value]) => name !== 'tabindex' && value.trim()))
    viewport.setAttribute('role', 'group')

  keepPosition(root, viewport, () => {
    root.classList.add('scroll-area')
    root.append(viewport)
    while (root.firstChild !== viewport) move(root.firstChild!, content, null)
    for (const [name, value] of attributes) {
      viewport.setAttribute(name, value)
      root.removeAttribute(name)
    }
  })

  return {
    viewport,
    content,
    restore() {
      keepPosition(viewport, root, () => {
        for (const [name, value] of attributes) root.setAttribute(name, value)
        unwrap(content)
        if (viewport.parentElement === root) unwrap(viewport)
      })
    },
  }
}

export function prepareMarkup(root: HTMLElement): Markup {
  const authored = readMarkup(root)
  const named = root.classList.contains('scroll-area')
  const { viewport, content, restore } = authored ? { ...authored, restore() {} } : generateMarkup(root)
  root.classList.add('scroll-area')
  return {
    viewport,
    content,
    restore() {
      restore()
      if (named) return
      root.classList.remove('scroll-area')
      if (!root.classList.length) root.removeAttribute('class')
    },
  }
}
