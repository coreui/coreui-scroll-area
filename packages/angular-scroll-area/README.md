# @coreui/angular-scroll-area

For Angular 22. Install the matching `@coreui/scroll-area` package alongside this adapter. Add `@import "@coreui/scroll-area/styles.css";` to the global stylesheet.

```ts
import { Component, input } from '@angular/core'
import { ScrollAreaComponent } from '@coreui/angular-scroll-area'

@Component({
  selector: 'app-activity',
  imports: [ScrollAreaComponent],
  template: `
    <button (click)="area.viewport.scrollTo({ top: 0 })">Back to top</button>
    <c-scroll-area #area ariaLabel="Activity" orientation="vertical" style="height: 16rem"
      (viewportScroll)="onScroll($event)">
      <ul>@for (item of items(); track item) { <li>{{ item }}</li> }</ul>
    </c-scroll-area>
  `,
})
export class Activity {
  readonly items = input.required<string[]>()

  onScroll(event: Event) {
    console.log(event.timeStamp)
  }
}
```

## Options and access

- Set a height or constrain the root in a flex or grid layout. Classes and styles apply to the root.
- `orientation` defaults to `both`. Use `vertical` or `horizontal` only if the content fits along the other axis.
- Set `visibility` to `hover` (default), `scroll`, `auto` or `always`. Use `autoHideDelay` to adjust the 600 ms wait before fading in hover and scroll modes.
- `(edgeReached)` fires when an edge comes within `overflowEdgeThreshold` pixels. `(edgeLeft)` fires when it moves farther away. The handler receives `top`, `bottom`, `start` or `end`. In RTL, `start` is on the right.
- Without an explicit mode, scrollbars appear on hover, focus, scroll or drag. Use `[autoHide]="false"` to keep them visible whenever content overflows.
- Use `ariaLabel` or `ariaLabelledby` to name the focusable viewport. A reference to a heading takes precedence over a direct label.
- `(viewportScroll)` receives the original native `Event`. After mounting, use `area.viewport` to read or change the scroll position. Call `area.update()` for an immediate measurement after external CSS changes the range. Text edits and changes to `dir` are observed automatically.
- Set `scrollbarGutter` to `stable` to reserve space and `overflowEdgeThreshold` to a non-negative pixel distance for edge attributes. See the [shared styles](../scroll-area/README.md#styling).

Changing options keeps the same viewport. Server rendering produces native scrollable markup. The component attaches the scrollbars in the browser and disposes them on removal.
