import { CScrollArea } from '@coreui/react-scroll-area'
import '@coreui/scroll-area/styles.css'

export function ScrollAreaDirectionExample() {
  return (
    <CScrollArea
      ariaLabel="آخر النشاطات"
      className="border rounded"
      dir="rtl"
      visibility="auto"
      orientation="vertical"
      style={{ height: '9rem' }}
    >
      <ol className="mb-0 p-4" lang="ar" style={{ lineHeight: '2rem' }}>
        <li>إنشاء مسودة</li>
        <li>تحميل الصور</li>
        <li>طلب المراجعة</li>
        <li>تحديث الملف</li>
        <li>اعتماد التغييرات</li>
        <li>نشر المقال</li>
      </ol>
    </CScrollArea>
  )
}
