# Changelog

All notable changes to the CoreUI Scroll Area packages are documented here. The four packages (`@coreui/scroll-area`, `@coreui/react-scroll-area`, `@coreui/vue-scroll-area`, `@coreui/angular-scroll-area`) are versioned and released together.

## 0.2.0 (2026-12-31)

- **Breaking:** `new ScrollArea(element)` no longer throws a `TypeError` for a plain `<div>` without the `scroll-area` class, the viewport and the content element. It adds the class, builds both elements around the children and keeps focus and the scroll position. `dispose()` puts the children and attributes back. Markup you write yourself works as before. Other elements without that markup, such as lists and elements with a `role`, still throw.
- `area.content` is the element that holds the scrolled children.
- `aria-label`, `aria-labelledby` and `tabindex` on the root move to the generated viewport, which gets `role="group"` when named.
- A `<div>` with the `scroll-area` class or `data-coreui-scroll-area` scrolls natively before the script runs.
- A root with the `hidden` attribute and a closed popover stay hidden.
- The viewport fills a root laid out as a flex container or a multi-column grid.

## 0.1.2 (2026-12-28)

- A `tabindex` other than `0` on `.scroll-area-viewport` is left as you set it, and `dispose()` restores the original value.

## 0.1.1 (2026-12-27)

- `@coreui/angular-scroll-area` ships in the Angular package format, so `ScrollAreaComponent` also works in Analog applications.
- The standalone script starts on pages where `window.coreui` is an ES module namespace, which cannot be extended.

## 0.1.0 (2026-12-27)

First release.

- Native scrolling with overlay scrollbars that can be dragged and clicked, with RTL, forced colors and reduced motion support.
- Options for orientation, visibility, thumb size, thumb dragging, track clicks, the scrollbar gutter and the overflow edge threshold.
- Edge events, scroll progress and `scrollToEdge()`.
- `CScrollArea` for React and Vue and `ScrollAreaComponent` for Angular over the same implementation and stylesheet, with server rendering.
- A standalone script that starts every element with `data-coreui-scroll-area`.
