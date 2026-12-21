import { Component } from '@angular/core'
import { ScrollAreaComponent } from '@coreui/angular-scroll-area'

@Component({
  selector: 'docs-scroll-area-introduction',
  imports: [ScrollAreaComponent],
  template: `
    <c-scroll-area
      ariaLabel="Project files"
      class="border rounded"
      orientation="vertical"
      style="height: 12rem"
      [autoHide]="false"
    >
      <ul class="list-group list-group-flush">
        <li class="list-group-item">Design brief.pdf</li>
        <li class="list-group-item">Cover photo.png</li>
        <li class="list-group-item">Budget.xlsx</li>
        <li class="list-group-item">Presentation.pptx</li>
        <li class="list-group-item">Meeting notes.docx</li>
        <li class="list-group-item">Interview.mp3</li>
        <li class="list-group-item">Brand assets.zip</li>
        <li class="list-group-item">Release notes.md</li>
      </ul>
    </c-scroll-area>
  `,
})
export class ScrollAreaIntroductionExample {}
