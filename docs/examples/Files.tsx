'use client'

import { CScrollArea, type ScrollAreaHandle } from '@coreui/react-scroll-area'
import '@coreui/scroll-area/styles.css'
import { useRef } from 'react'

export function Files() {
  const area = useRef<ScrollAreaHandle>(null)
  return (
    <>
      <CScrollArea
        ref={area}
        ariaLabel="Project files"
        orientation="vertical"
        autoHide={false}
        dir="ltr"
        style={{ height: '13rem' }}
      >
        <ul style={{ lineHeight: '2rem' }}>
          <li>Design brief.pdf</li>
          <li>Cover photo.png</li>
          <li>Budget.xlsx</li>
          <li>Presentation.pptx</li>
          <li>Meeting notes.docx</li>
          <li>Interview.mp3</li>
          <li>Brand assets.zip</li>
          <li>Release notes.md</li>
        </ul>
      </CScrollArea>
      <button type="button" onClick={() => area.current?.viewport.scrollTo({ top: 0 })}>
        Back to top
      </button>
    </>
  )
}
