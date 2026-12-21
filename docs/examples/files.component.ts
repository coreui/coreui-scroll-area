import { Component } from '@angular/core'
import { ScrollAreaComponent } from '@coreui/angular-scroll-area'

@Component({
  selector: 'app-files',
  imports: [ScrollAreaComponent],
  template: `
    <c-scroll-area
      #area
      ariaLabel="Project files"
      orientation="vertical"
      [autoHide]="false"
      dir="ltr"
      style="height: 13rem"
    >
      <ul style="line-height: 2rem">
        <li>Design brief.pdf</li>
        <li>Cover photo.png</li>
        <li>Budget.xlsx</li>
        <li>Presentation.pptx</li>
        <li>Meeting notes.docx</li>
        <li>Interview.mp3</li>
        <li>Brand assets.zip</li>
        <li>Release notes.md</li>
      </ul>
    </c-scroll-area>
    <button type="button" (click)="area.viewport.scrollTo({ top: 0 })">Back to top</button>
  `,
})
export class FilesComponent {}
