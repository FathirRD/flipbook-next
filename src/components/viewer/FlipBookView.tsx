'use client'

import React, { forwardRef, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react'
import { OverlayElement } from '@/modules/overlays/types'
import { ManifestPage } from '@/modules/publish/types'

export type FlipBookHandle = {
  flipNext: () => void
  flipPrev: () => void
  turnToPage: (page: number) => void
}

type Props = {
  pages: ManifestPage[]
  overlays: OverlayElement[]
  page: number
  pageWidth: number
  pageHeight: number
  onPageChange: (page: number) => void
  onSelectOverlay?: (overlay: OverlayElement) => void
}

type PageProps = {
  page: ManifestPage
  overlays: OverlayElement[]
  onSelect?: (ov: OverlayElement) => void
}

const FlipPage = forwardRef<HTMLDivElement, PageProps>(({ page, overlays, onSelect }, ref) => {
  return (
    <div ref={ref} className="relative h-full w-full bg-slate-900">
      <img src={page.src} alt={`Page ${page.index}`} className="h-full w-full object-contain" />
      <div className="absolute inset-0">
        {overlays.map((ov) => (
          <button
            key={ov.id}
            type="button"
            className="absolute bg-cyan-300/10 border border-cyan-300/50 rounded-md"
            style={{
              left: `${ov.x * 100}%`,
              top: `${ov.y * 100}%`,
              width: `${ov.w * 100}%`,
              height: `${ov.h * 100}%`,
            }}
            onClick={(e) => {
              e.stopPropagation()
              onSelect?.(ov)
            }}
          />
        ))}
      </div>
    </div>
  )
})
FlipPage.displayName = 'FlipPage'

export const FlipBookView = forwardRef<FlipBookHandle, Props>(
  ({ pages, overlays, page, pageWidth, pageHeight, onPageChange, onSelectOverlay }, ref) => {
    const bookRef = useRef<any>(null)
    const [ready, setReady] = useState(false)

    // lazy load react-pageflip on the client (supports ref)
    const [HTMLFlipBook, setHTMLFlipBook] = useState<any>(null)
    useEffect(() => {
      let alive = true
      import('react-pageflip')
        .then((mod: any) => {
          if (!alive) return
          const Comp = mod.default || mod.HTMLFlipBook
          setHTMLFlipBook(() => Comp)
        })
        .catch((err) => console.error('Failed to load react-pageflip', err))
      return () => {
        alive = false
      }
    }, [])

    const overlayByPage = useMemo(() => {
      const map = new Map<number, OverlayElement[]>()
      overlays.forEach((ov) => {
        const list = map.get(ov.page) ?? []
        list.push(ov)
        map.set(ov.page, list)
      })
      return map
    }, [overlays])

    useImperativeHandle(ref, () => ({
      flipNext: () => bookRef.current?.pageFlip()?.flipNext?.(),
      flipPrev: () => bookRef.current?.pageFlip()?.flipPrev?.(),
      turnToPage: (nextPage: number) => bookRef.current?.pageFlip()?.turnToPage?.(nextPage - 1),
    }))

    useEffect(() => {
      if (!ready) return
      bookRef.current?.pageFlip()?.turnToPage?.(page - 1)
    }, [page, ready])

    if (!HTMLFlipBook) return <div className="panel">Loading flip view...</div>

    return (
      <HTMLFlipBook
        ref={bookRef}
        width={pageWidth}
        height={pageHeight}
        size="stretch"
        minWidth={480}
        maxWidth={1600}
        minHeight={420}
        maxHeight={1600}
        usePortrait
        clickEventForward
        onFlip={(e: any) => {
          const idx = typeof e?.data === 'number' ? e.data : e?.page
          const nextPage = Number(idx) + 1
          if (!Number.isNaN(nextPage)) onPageChange(nextPage)
        }}
        className="w-full h-full"
        style={{ margin: '0 auto' }}
        onInit={() => setReady(true)}
      >
        {pages.map((p) => (
          <FlipPage key={p.index} page={p} overlays={overlayByPage.get(p.index) ?? []} onSelect={onSelectOverlay} />
        ))}
      </HTMLFlipBook>
    )
  }
)
FlipBookView.displayName = 'FlipBookView'
