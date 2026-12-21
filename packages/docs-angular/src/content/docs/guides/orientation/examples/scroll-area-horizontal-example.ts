import { Component } from '@angular/core'
import { ScrollAreaComponent } from '@coreui/angular-scroll-area'
@Component({
  selector: 'docs-scroll-area-horizontal',
  imports: [ScrollAreaComponent],
  template: `<c-scroll-area
    ariaLabel="Months"
    class="border rounded"
    style="height: 5rem"
    [autoHide]="false"
    orientation="horizontal"
    ><div class="d-flex gap-2 p-2" style="width: max-content">
      <span class="border rounded px-4 py-2">January</span
      ><span class="border rounded px-4 py-2">February</span
      ><span class="border rounded px-4 py-2">March</span
      ><span class="border rounded px-4 py-2">April</span
      ><span class="border rounded px-4 py-2">May</span><span class="border rounded px-4 py-2">June</span
      ><span class="border rounded px-4 py-2">July</span
      ><span class="border rounded px-4 py-2">August</span
      ><span class="border rounded px-4 py-2">September</span
      ><span class="border rounded px-4 py-2">October</span
      ><span class="border rounded px-4 py-2">November</span
      ><span class="border rounded px-4 py-2">December</span>
    </div></c-scroll-area
  >`,
})
export class ScrollAreaHorizontalExample {}
