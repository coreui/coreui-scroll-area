# CoreUI Scroll Area

Native scrolling with customizable overlay scrollbars. The vanilla package includes TypeScript declarations, an ES module, a standalone browser script and CSS. No runtime dependencies.

[Usage and API](packages/scroll-area/README.md) · [Interactive demo](demo/index.html)

## Run locally

Use Node.js 24 or newer and npm. From the repository root, run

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

The test command rebuilds the package and runs Node and browser tests. Set `BROWSERS=chromium,firefox` to select engines. On macOS 14 the WebKit tests use a matching Playwright driver for the frozen browser build. Other systems use the normal Playwright dependency.

## Try the package in another project

Run `npm pack --workspace @coreui/scroll-area` from the repository root, then install the resulting local tarball in the consuming project. Build artifacts are generated locally.

## License

[MIT](LICENSE)
