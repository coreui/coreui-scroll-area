# CoreUI Scroll Area

Native scrolling with customizable overlay scrollbars. The React, Vue and Angular components share the vanilla implementation and stylesheet. Each package includes TypeScript declarations. It works without the rest of CoreUI.

```sh
npm install @coreui/scroll-area
```

Add the adapter for your framework in the same version, for example `npm install @coreui/react-scroll-area @coreui/scroll-area`.

## Documentation

| Edition | Documentation |
| --- | --- |
| JavaScript | <https://coreui.io/scroll-area/docs/getting-started/introduction/> |
| React | <https://coreui.io/scroll-area/react/docs/getting-started/introduction/> |
| Vue | <https://coreui.io/scroll-area/vue/docs/getting-started/introduction/> |
| Angular | <https://coreui.io/scroll-area/angular/docs/getting-started/introduction/> |

## Usage

```html
<div class="scroll-area" style="height: 16rem" data-coreui-scroll-area data-coreui-orientation="vertical">
  <div class="scroll-area-viewport" role="group" aria-label="Recent updates" tabindex="0">
    <ul class="scroll-area-content">
      <li>First update</li>
      <li>Second update</li>
    </ul>
  </div>
</div>
```

```js
import { ScrollArea } from '@coreui/scroll-area'
import '@coreui/scroll-area/styles.css'

const area = new ScrollArea(document.querySelector('.scroll-area'), { visibility: 'auto' })
```

A track appears only when the content is taller than the viewport, so add items until the list exceeds 16rem.

In React the component creates the viewport and the content wrapper:

```tsx
import { CScrollArea } from '@coreui/react-scroll-area'
import '@coreui/scroll-area/styles.css'

<CScrollArea ariaLabel="Recent updates" orientation="vertical" style={{ height: '16rem' }}>
  <ul>{items.map((item) => <li key={item}>{item}</li>)}</ul>
</CScrollArea>
```

## Packages

| Package | Entry point | Scroll event | Edge events |
| --- | --- | --- | --- |
| [@coreui/scroll-area](packages/scroll-area/README.md) | `new ScrollArea(root)` or standalone HTML | `viewport.addEventListener('scroll', fn)` | `edgeReached.coreui.scroll-area`, `edgeLeft.coreui.scroll-area` on the root |
| [@coreui/react-scroll-area](packages/react-scroll-area/README.md) | `<CScrollArea>` | `onScroll` | `onEdgeReached`, `onEdgeLeft` |
| [@coreui/vue-scroll-area](packages/vue-scroll-area/README.md) | `<CScrollArea>` | `@scroll` | `@edge-reached`, `@edge-left` |
| [@coreui/angular-scroll-area](packages/angular-scroll-area/README.md) | `<c-scroll-area>` | `(viewportScroll)` | `(edgeReached)`, `(edgeLeft)` |

Load `@coreui/scroll-area/styles.css` once. The components create the viewport and content wrapper, then attach the scrollbars in the browser. Do not initialize the same component with the standalone script. See the [interactive vanilla demo](demo/index.html) for styling, RTL and resizing examples.

## Development

Use Node.js 24.15+ (24.x) or 26+ and npm.

```sh
npm ci
npx playwright install chromium firefox webkit
npm run build
npm run lint
npm test
```

- `demo/index.html` opens directly in a browser after a build.
- Lint builds the packages, type-checks example consumers and checks formatting.
- The tests rebuild all packages and check the vanilla API, server rendering, hydration and component lifecycles. Set `BROWSERS=chromium,firefox` to select engines. On macOS 14 the WebKit tests use a matching Playwright driver for the frozen browser build.
- `npm run docs:dev` serves the JavaScript docs, `npm run dev -w packages/docs-react` the React ones; `packages/docs-vue` and `packages/docs-angular` work the same way.
- `npm run docs:build` builds the packages, the API tables and the four sites. `npm run docs:preview` serves them at `http://localhost:4173/scroll-area/docs/`, and `npm run docs:test` exercises the built pages. The Angular site compiles a full copy of the adapter; the library package keeps its partial compilation.

## Data Grid

CoreUI Data Grid handles 100,000+ rows with sorting, filtering, virtualization, column pinning, inline editing and CSV export. It works with CoreUI or on its own: the package has a standalone stylesheet.

```sh
npm install @coreui/data-grid
```

One commercial license covers JavaScript, React, Vue and Angular.

- [Data Grid](https://coreui.io/data-grid/?src=readme-scroll-area-github)
- [Documentation](https://coreui.io/data-grid/docs/getting-started/introduction/?src=readme-scroll-area-github)

## Scheduler

CoreUI Scheduler has six views (day, week, month, agenda, resources and timeline) with drag & drop, RFC 5545 recurrence and DST-safe time handling. It works with CoreUI or on its own as well.

```sh
npm install @coreui/scheduler
```

One commercial license covers JavaScript, React, Vue and Angular.

- [Scheduler](https://coreui.io/scheduler/?src=readme-scroll-area-github)
- [Documentation](https://coreui.io/scheduler/docs/getting-started/introduction/?src=readme-scroll-area-github)

## Other CoreUI libraries

- [Input Mask](https://github.com/coreui/coreui-input-mask#readme): headless masks for phone numbers, dates, amounts and other text in a native input. MIT.
- CoreUI components for [Bootstrap](https://coreui.io/bootstrap/docs/), [React](https://coreui.io/react/docs/getting-started/introduction/), [Vue](https://coreui.io/vue/docs/getting-started/introduction/) and [Angular](https://coreui.io/angular/docs/getting-started/introduction/). MIT, with a commercial PRO edition.
- [CoreUI Icons](https://coreui.io/icons/): more than 1,500 free icons.

## License

[MIT](LICENSE)
