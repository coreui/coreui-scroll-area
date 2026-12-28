# Changelog

All notable changes to the CoreUI Scroll Area packages are documented here. The four packages (`@coreui/scroll-area`, `@coreui/react-scroll-area`, `@coreui/vue-scroll-area`, `@coreui/angular-scroll-area`) are versioned and released together.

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
