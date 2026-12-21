<script setup lang="ts">
import { CScrollArea } from '@coreui/vue-scroll-area'
import '@coreui/scroll-area/styles.css'
</script>
<template>
  <CScrollArea
    aria-label="آخر النشاطات"
    class="border rounded"
    dir="rtl"
    style="height: 9rem"
    :auto-hide="false"
    orientation="vertical"
    ><ol class="mb-0 p-4" lang="ar" style="line-height: 2rem">
      <li>إنشاء مسودة</li>
      <li>تحميل الصور</li>
      <li>طلب المراجعة</li>
      <li>تحديث الملف</li>
      <li>اعتماد التغييرات</li>
      <li>نشر المقال</li>
    </ol></CScrollArea
  >
</template>
