# CoreUI Scroll Area

Native scrolling with customizable overlay scrollbars. The React, Vue and Angular components share the vanilla implementation and stylesheet. Each package includes TypeScript declarations.

## Documentation

After `npm ci`, run `npm run docs:build` and open `docs/dist/index.html` in a browser. The page works offline and includes interactive examples, setup instructions for each framework, the API reference and CSS customization. The [example sources](docs/examples) are also available individually.

With the Playwright browsers installed, run `npm run docs:test` to rebuild the page and check the examples in Chromium, Firefox and WebKit.

| Package | Entry point | Scroll event |
| --- | --- | --- |
| [@coreui/scroll-area](packages/scroll-area/README.md) | `new ScrollArea(root)` or standalone HTML | `viewport.addEventListener('scroll', fn)` |
| [@coreui/react-scroll-area](packages/react-scroll-area/README.md) | `<CScrollArea>` | `onScroll` |
| [@coreui/vue-scroll-area](packages/vue-scroll-area/README.md) | `<CScrollArea>` | `@scroll` |
| [@coreui/angular-scroll-area](packages/angular-scroll-area/README.md) | `<c-scroll-area>` | `(viewportScroll)` |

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

Run `npm pack --workspaces` from the repository root. Install the vanilla tarball and your framework tarball together in the consuming project. For example, from a React app in a sibling directory, run

```sh
npm install ../coreui-scroll-area/coreui-scroll-area-0.0.0.tgz ../coreui-scroll-area/coreui-react-scroll-area-0.0.0.tgz
```

## License

[MIT](LICENSE)
