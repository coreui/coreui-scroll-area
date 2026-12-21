import { Component } from '@angular/core'
import { ScrollAreaComponent } from '@coreui/angular-scroll-area'
@Component({
  selector: 'docs-scroll-area-customizing',
  imports: [ScrollAreaComponent],
  template: `<c-scroll-area
    ariaLabel="Activity"
    class="border rounded themed-area"
    style="height: 9rem"
    [autoHide]="false"
    orientation="vertical"
    [overflowEdgeThreshold]="8"
    scrollbarGutter="stable"
    ><ol class="mb-0 py-2" style="line-height: 2rem">
      <li>Draft created</li>
      <li>Images uploaded</li>
      <li>Review requested</li>
      <li>Revision submitted</li>
      <li>Changes approved</li>
      <li>Draft published</li>
    </ol></c-scroll-area
  >`,
})
export class ScrollAreaCustomizingExample {}
