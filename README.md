# CoreUI Scroll Area

Native scrolling with customizable overlay scrollbars. The React, Vue and Angular components share the vanilla implementation and stylesheet. Each package includes TypeScript declarations.

```sh
npm install @coreui/scroll-area
```

Add the adapter for your framework in the same version, for example `npm install @coreui/react-scroll-area @coreui/scroll-area`.

## Documentation

Run `npm ci` and `npm run docs:build` to build the packages, generate the API tables and build the four Astro sites. Each site uses `@coreui/astro-docs` and lives in its own workspace.

Run `npm run docs:dev` for JavaScript or `npm run dev -w packages/docs-react` for React. Use the same command with `packages/docs-vue` or `packages/docs-angular` for those frameworks. For the built sites, run `npm run docs:preview` and open [JavaScript](http://localhost:4173/scroll-area/docs/), [React](http://localhost:4173/scroll-area/react/docs/), [Vue](http://localhost:4173/scroll-area/vue/docs/) or [Angular](http://localhost:4173/scroll-area/angular/docs/).

Run `npm run docs:test` with the Playwright browsers installed to exercise the built pages and examples. The Angular docs compile a full copy of the adapter for Astro. The library package keeps its partial compilation for Angular applications.

| Package | Entry point | Scroll event | Edge events |
| --- | --- | --- | --- |
| [@coreui/scroll-area](packages/scroll-area/README.md) | `new ScrollArea(root)` or standalone HTML | `viewport.addEventListener('scroll', fn)` | `edgeReached.coreui.scroll-area`, `edgeLeft.coreui.scroll-area` on the root |
| [@coreui/react-scroll-area](packages/react-scroll-area/README.md) | `<CScrollArea>` | `onScroll` | `onEdgeReached`, `onEdgeLeft` |
| [@coreui/vue-scroll-area](packages/vue-scroll-area/README.md) | `<CScrollArea>` | `@scroll` | `@edge-reached`, `@edge-left` |
| [@coreui/angular-scroll-area](packages/angular-scroll-area/README.md) | `<c-scroll-area>` | `(viewportScroll)` | `(edgeReached)`, `(edgeLeft)` |

Load `@coreui/scroll-area/styles.css` once. The components create the viewport and content wrapper, then attach the scrollbars in the browser. Do not initialize the same component with the standalone script. See the [interactive vanilla demo](demo/index.html) for styling, RTL and resizing examples.

## Run locally

Use Node.js 24.15+ (24.x) or 26+ and npm. From the repository root, run

```sh
npm ci
npm run build
```

Open `demo/index.html` directly in a browser. Expand Reports to change the navigation height, drag the table in either direction, add activity and try the RTL and auto-hide controls.

## Verify

```sh
npx playwright install chromium firefox webkit
npm run lint
npm test
```

Lint builds the packages, type-checks example consumers and checks formatting. The test command rebuilds all packages and checks the vanilla API, server rendering, hydration and component lifecycles. Set `BROWSERS=chromium,firefox` to select engines. On macOS 14 the WebKit tests use a matching Playwright driver for the frozen browser build. Other systems use the normal Playwright dependency.

## Try the package in another project

Run `npm pack -w packages/scroll-area -w packages/react-scroll-area` from the repository root for React. Substitute the corresponding workspace for Vue or Angular. Install both archives together in the consuming project. For example, from a React app in a sibling directory, run

```sh
npm install ../coreui-scroll-area/coreui-scroll-area-0.1.0.tgz ../coreui-scroll-area/coreui-react-scroll-area-0.1.0.tgz
```

## License

[MIT](LICENSE)
