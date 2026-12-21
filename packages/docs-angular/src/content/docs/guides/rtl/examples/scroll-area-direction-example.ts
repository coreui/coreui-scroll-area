import { Component } from '@angular/core'
import { ScrollAreaComponent } from '@coreui/angular-scroll-area'
@Component({
  selector: 'docs-scroll-area-direction',
  imports: [ScrollAreaComponent],
  template: `<c-scroll-area
    ariaLabel="آخر النشاطات"
    class="border rounded"
    dir="rtl"
    style="height: 9rem"
    [autoHide]="false"
    orientation="vertical"
    ><ol class="mb-0 p-4" lang="ar" style="line-height: 2rem">
      <li>إنشاء مسودة</li>
      <li>تحميل الصور</li>
      <li>طلب المراجعة</li>
      <li>تحديث الملف</li>
      <li>اعتماد التغييرات</li>
      <li>نشر المقال</li>
    </ol></c-scroll-area
  >`,
})
export class ScrollAreaDirectionExample {}
