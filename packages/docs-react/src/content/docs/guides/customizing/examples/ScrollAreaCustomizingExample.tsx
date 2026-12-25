import { CScrollArea } from '@coreui/react-scroll-area'
import '@coreui/scroll-area/styles.css'

export function ScrollAreaCustomizingExample() {
  return (
    <CScrollArea
      ariaLabel="Activity"
      className="border rounded themed-area"
      visibility="auto"
      orientation="vertical"
      overflowEdgeThreshold={8}
      scrollbarGutter="stable"
      style={{ height: '9rem' }}
    >
      <ol className="mb-0 py-2" style={{ lineHeight: '2rem' }}>
        <li>Draft created</li>
        <li>Images uploaded</li>
        <li>Review requested</li>
        <li>Revision submitted</li>
        <li>Changes approved</li>
        <li>Draft published</li>
      </ol>
    </CScrollArea>
  )
}
