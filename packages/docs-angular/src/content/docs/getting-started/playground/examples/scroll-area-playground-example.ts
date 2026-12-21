import { Component, signal } from '@angular/core'
import { ScrollAreaComponent } from '@coreui/angular-scroll-area'
@Component({
  selector: 'docs-scroll-area-playground',
  imports: [ScrollAreaComponent],
  template: ` <div class="d-flex flex-wrap align-items-center gap-3 mb-3">
      <label
        >Visibility<select
          class="form-select form-select-sm"
          #mode
          (change)="visibility.set(modes[mode.selectedIndex])"
        >
          <option value="hover">hover</option>
          <option value="scroll">scroll</option>
          <option value="auto">auto</option>
          <option value="always">always</option>
        </select></label
      >
      <label
        >Hide delay<select
          class="form-select form-select-sm"
          #delaySelect
          [value]="delay()"
          (change)="delay.set(+delaySelect.value)"
        >
          <option value="0">0 ms</option>
          <option value="300">300 ms</option>
          <option value="600">600 ms</option>
          <option value="1200">1200 ms</option>
        </select></label
      >
      <button type="button" class="btn btn-outline-primary btn-sm" (click)="items.set([1, 2])">
        Short list
      </button>
      <label
        ><input
          #reserve
          class="form-check-input"
          type="checkbox"
          (change)="stable.set(reserve.checked)"
        />
        Reserve space</label
      >
      <label
        ><input
          #direction
          class="form-check-input"
          type="checkbox"
          (change)="rtl.set(direction.checked)"
        />
        RTL</label
      >
      <button class="btn btn-outline-primary btn-sm" type="button" (click)="add()">Add item</button>
      <button class="btn btn-outline-primary btn-sm" type="button" (click)="reset()">Reset</button>
    </div>
    <c-scroll-area
      ariaLabel="Queue"
      [visibility]="visibility()"
      [autoHideDelay]="delay()"
      [attr.dir]="rtl() ? 'rtl' : 'ltr'"
      orientation="vertical"
      [scrollbarGutter]="stable() ? 'stable' : 'overlay'"
      class="border rounded"
      style="height:10rem"
    >
      <ol class="py-2 mb-0" style="line-height:2rem">
        @for (i of items(); track i) {
          <li>Task {{ i }}</li>
        }
      </ol>
    </c-scroll-area>`,
})
export class ScrollAreaPlaygroundExample {
  readonly modes = ['hover', 'scroll', 'auto', 'always'] as const
  readonly visibility = signal<(typeof this.modes)[number]>('hover')
  readonly delay = signal(600)
  readonly rtl = signal(false)
  readonly stable = signal(false)
  readonly items = signal(Array.from({ length: 8 }, (_, i) => i + 1))
  add() {
    this.items.update((items) => [...items, items.length + 1])
  }
  reset() {
    this.items.set(Array.from({ length: 8 }, (_, i) => i + 1))
  }
}
