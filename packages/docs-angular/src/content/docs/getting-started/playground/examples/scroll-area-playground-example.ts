import { Component, signal } from '@angular/core'
import { ScrollAreaComponent } from '@coreui/angular-scroll-area'
@Component({
  selector: 'docs-scroll-area-playground',
  imports: [ScrollAreaComponent],
  template: ` <div class="d-flex flex-wrap align-items-center gap-3 mb-3">
      <label
        ><input #toggle class="form-check-input" type="checkbox" (change)="hide.set(toggle.checked)" />
        Auto-hide</label
      >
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
      [autoHide]="hide()"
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
  readonly hide = signal(false)
  readonly rtl = signal(false)
  readonly stable = signal(false)
  readonly items = signal(Array.from({ length: 8 }, (_, i) => i + 1))
  add() {
    this.items.update((items) => [...items, items.length + 1])
  }
  reset() {
    this.items.update((items) => items.slice(0, 8))
  }
}
