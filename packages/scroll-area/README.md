# @coreui/scroll-area

CoreUI Scroll Area keeps the browser in charge of scrolling and draws draggable tracks over a native viewport. It works without the rest of CoreUI.

```sh
npm install @coreui/scroll-area
```

## Markup

Give a `<div>` a constrained height or a bounded flex or grid slot and put the content inside.

```html
<div id="updates" aria-label="Recent updates" style="height: 16rem">
  <ul>
    <li>First update</li>
    <li>Second update</li>
  </ul>
</div>
```

Starting an instance adds the `scroll-area` class and moves the children into two generated elements:

```html
<div id="updates" class="scroll-area" style="height: 16rem">
  <div class="scroll-area-viewport" role="group" aria-label="Recent updates">
    <div class="scroll-area-content">…</div>
  </div>
</div>
```

`aria-label`, `aria-labelledby` and `tabindex` move from the root to the viewport, and a named viewport gets `role="group"`. Focus and the scroll position are kept. `dispose()` removes the generated elements and returns the children and attributes to the root.

Children are no longer direct children of the root, so selectors such as `#updates > p` and a `gap` on the root stop reaching them. Style `.scroll-area-content` instead. Padding on the root stays outside the scrolled area. Put it on `.scroll-area-content` to scroll it with the content.

Add new content to `area.content`. Nodes added directly to the root sit beside the viewport and do not scroll. Call `dispose()` before replacing the contents of the root.

In browsers without `moveBefore()`, such as Safari, an `iframe` inside the root reloads when the instance starts and when it is disposed. Write the markup yourself to avoid it.

### Writing the markup yourself

Write all three elements to keep them in place, for example to make a list the content element. The library then adds only the tracks. The root and the content can be any element.

```html
<div class="scroll-area" id="updates" style="height: 16rem">
  <div class="scroll-area-viewport" role="group" aria-label="Recent updates" tabindex="0">
    <ul class="scroll-area-content">
      <li>First update</li>
      <li>Second update</li>
    </ul>
  </div>
</div>
```

The markup is generated only in a plain `<div>`. A `<ul>`, a `<nav>`, an element with a `role` or an editable element throws a `TypeError`, because extra elements would break its semantics. Put it inside a `<div>` or write the markup yourself.

Use a meaningful accessible name when the surrounding context does not identify the area. A track only appears when the content exceeds the available height.

### Before the script runs

Add `class="scroll-area"` or `data-coreui-scroll-area` to the `<div>` and it scrolls natively until the instance starts and after `dispose()`. A `<div>` with neither gets no styles from the library outside that time. Markup you write yourself needs the class.

### Layout of the root

Load the stylesheet before your own styles. The viewport fills a root laid out as a grid or a flex container. A root with `display: block` also needs a `height`, because `max-height` alone does not limit the viewport there. For an element that toggles between `none` and `block`, such as a dropdown menu, place the area inside it.

## ES modules

```ts
import { ScrollArea } from '@coreui/scroll-area'
import '@coreui/scroll-area/styles.css'

const root = document.querySelector<HTMLElement>('#updates')!
const area = new ScrollArea(root, { visibility: 'auto' })
area.viewport.scrollTo({ top: 0 })
```

Importing the module does not scan the document. Create instances after mounting and call `area.dispose()` before removing a root. The module can be imported during server rendering.

## Standalone HTML

Load the stylesheet before the script. You can also serve both files from `dist/` yourself.

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@coreui/scroll-area@0.2.0/dist/styles.css">
<script defer src="https://cdn.jsdelivr.net/npm/@coreui/scroll-area@0.2.0/dist/coreui-scroll-area.min.js"></script>
```

```html
<div data-coreui-scroll-area data-coreui-orientation="vertical" aria-label="Recent updates" style="height: 16rem">
  <ul>
    <li>First update</li>
    <li>Second update</li>
  </ul>
</div>
```

The script initializes elements marked with `data-coreui-scroll-area` once the document is ready. For roots added later use `window.coreui.ScrollArea.getOrCreateInstance(root)`. Choose one entry point per page.

## Options

| Option | HTML attribute | Default | Values |
| --- | --- | --- | --- |
| `visibility` | `data-coreui-visibility` | `hover` | `hover`, `scroll`, `auto` or `always` |
| `autoHideDelay` | `data-coreui-auto-hide-delay` | `600` | 0 to 2147483647 ms |
| `minThumbSize` | `data-coreui-min-thumb-size` | `24` | Non-negative pixels, capped at half the track |
| `maxThumbSize` | `data-coreui-max-thumb-size` | `0` | Zero for no limit, otherwise at least the minimum |
| `thumbDrag` | `data-coreui-thumb-drag` | `true` | Allow dragging the thumb |
| `trackClick` | `data-coreui-track-click` | `true` | Allow paging on a track click |
| `orientation` | `data-coreui-orientation` | `'both'` | `'vertical'`, `'horizontal'`, `'both'` |
| `overflowEdgeThreshold` | `data-coreui-overflow-edge-threshold` | `0` | Finite non-negative number of pixels |
| `scrollbarGutter` | `data-coreui-scrollbar-gutter` | `'overlay'` | `'overlay'` or `'stable'` |

JavaScript options take precedence over attributes. The default `hover` mode shows tracks on hover, focus, scroll and drag. Use `scroll` for scrolling and dragging alone. Both wait for `autoHideDelay` before fading out. Use `auto` to show tracks on overflowing axes and `always` to keep an inactive thumb on axes without overflow. A single-axis layout hides overflow on the other axis, so ensure all content fits in that dimension.

## API

- `new ScrollArea(root, options?)` creates an instance. A duplicate instance, an invalid option, incomplete markup or a root that cannot be rebuilt throws a `TypeError` before anything changes.
- `ScrollArea.getOrCreateInstance(root, options?)` returns the existing instance or creates one. Options apply only on creation.
- `area.content` holds the scrolled children. Add and remove content there.
- `area.viewport` is the scrolling element. Use its native `scroll` event, `scrollTop`, `scrollLeft`, `scrollBy()` and `scrollTo()`.
- `area.update()` measures synchronously. The area watches size changes, edits to text and children, and direction changes through `dir` on the viewport or its ancestors. Call it after external CSS changes the scroll range without a resize or DOM mutation.
- `area.dispose()` stops observation and interaction, removes the tracks and any generated markup and returns the root to its state before the start. It is safe to call twice.
- `area.getScrollProgress()` returns logical fractions `{ x, y }` from 0 to 1. An inactive axis returns 0.
- `area.scrollToEdge('end', 'smooth')` moves one axis. Use `top`, `bottom`, `start` or `end` and an optional native scroll behavior. In RTL, start is on the right.

### Live changes

Use `setOrientation()`, `setScrollbarGutter()`, `setOverflowEdgeThreshold()`, `setVisibility()` and `setAutoHideDelay()` on the existing instance. Use `setMinThumbSize()` or `setMaxThumbSize()` for a single limit and `setThumbSizeLimits(min, max)` to change both at once.

```js
area.setThumbSizeLimits(20, 72)
area.disableTrackClick()
area.enableThumbDrag()
area.setVisibility('scroll')
```

Reverse the interaction settings with `enableTrackClick()` and `disableThumbDrag()`. Invalid values throw a TypeError before the setting changes.

## Styling

```css
#updates {
  --cui-scroll-area-size: 7px;
  --cui-scroll-area-thumb-color: #82889b;
  --cui-scroll-area-thumb-hover-color: #50556a;
  --cui-scroll-area-track-color: transparent;
}
```

The visible thumb defaults to 6px. Set `scrollbarGutter: 'stable'` to keep the track hit area (at least 14px) clear of links and buttons on each enabled axis. The space stays reserved while tracks fade or content fits. Native scrollbars keep their system layout. A hidden track does not handle pointer input.

The tracks fade in and out over `--cui-scroll-area-fade-duration` (150ms). Reduced motion disables both transitions. A fading track releases pointer input immediately when hiding.

Each suffix `x-start`, `x-end`, `y-start` and `y-end` identifies an edge. For example, `--cui-scroll-area-overflow-y-end` gives the remaining distance to the bottom in pixels and `data-overflow-y-end` is present when that distance exceeds `overflowEdgeThreshold`. X starts on the right in RTL.

Read the four distance variables on the root. They do not inherit into the scrolling content.

The root exposes `data-overflow-x`, `data-overflow-y`, `data-dragging` and `data-scrolling` as presence attributes. Each `.scroll-area-scrollbar` has a `data-orientation` and contains one `.scroll-area-thumb`. The viewport's computed direction controls RTL placement.

## Keyboard and native fallback

With a missing or `0` `tabindex`, the viewport enters the tab order when it overflows on an enabled axis. Any other value stays as you set it. The tracks have no tab stop. Keyboard, touch and wheel gestures over the content stay native. Click an empty part of a track to move by a page or drag the thumb to reposition. Forced colors and devices without a fine pointer use system scrollbars.

## CoreUI sidebar

Place the root between the sidebar header and footer. Use the existing list as the content element, for example `<ul class="sidebar-nav scroll-area-content" data-coreui="navigation">`. Remove any SimpleBar initialization from that list. Apply the following rules after your sidebar styles to keep a single scrollable viewport.

```css
.sidebar-scroll {
  flex: 1;
  min-block-size: 0;
}

.sidebar-scroll .sidebar-nav {
  overflow: visible;
  min-height: 100%;
}
```

Add `sidebar-scroll` to the root and set `data-coreui-orientation="vertical"`.

## Edge events

Listen on the root for `edgeReached.coreui.scroll-area` and `edgeLeft.coreui.scroll-area`. Read `event.detail.edge` for `top`, `bottom`, `start` or `end`. The events fire once per crossing of `overflowEdgeThreshold`, including layout changes. The first measurement, a changed orientation, gutter or threshold and axes without overflow are silent. Events do not bubble.

## Documentation

<https://coreui.io/scroll-area/docs/getting-started/introduction/>

## More from CoreUI

- [JavaScript Data Grid](https://coreui.io/data-grid/javascript/?src=readme-scroll-area-npm): 100,000+ rows with sorting, filtering, virtualization, column pinning, inline editing and CSV export. Commercial license.
- [JavaScript Scheduler](https://coreui.io/scheduler/javascript/?src=readme-scroll-area-npm): six views (day, week, month, agenda, resources and timeline) with drag & drop, RFC 5545 recurrence and DST-safe time handling. Commercial license.
- [CoreUI for Bootstrap](https://coreui.io/bootstrap/docs/): the component library. MIT, with a commercial PRO edition.
- [Input Mask](https://github.com/coreui/coreui-input-mask#readme): headless masks for phone numbers, dates, amounts and other text in a native input. MIT.

## License

[MIT](LICENSE)
