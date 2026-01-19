 'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { OverlayElement } from '@/modules/overlays/types'
import { ManifestPage } from '@/modules/publish/types'

type Props = {
  bookId: string
  slug: string
  version: string
  pages: ManifestPage[]
}

type DraftRect = { x: number; y: number; w: number; h: number } | null

type OverlayItem = {
  id: string
  page: number
  x: number
  y: number
  w: number
  h: number
  href: string
  title?: string
}

export default function OverlayEditor({ bookId, slug, version, pages }: Props) {
  const [page, setPage] = useState(1)
  const [overlays, setOverlays] = useState<OverlayItem[]>([])
  const [modal, setModal] = useState<{ rect: DraftRect } | null>(null)
  const [form, setForm] = useState({ href: '', title: '' })
  const containerRef = useRef<HTMLDivElement>(null)
  const draftRef = useRef<DraftRect>(null)
  const [dragging, setDragging] = useState<{ id: string; mode: 'move' | 'resize'; startX: number; startY: number; orig: OverlayItem } | null>(null)
  const [loading, setLoading] = useState(true)

  const currentPage = pages.find((p) => p.index === page)
  const pageOverlays = overlays.filter((o) => o.page === page)

  useEffect(() => {
    setLoading(true)
    fetch(`/books/${slug}/${version}/overlays.custom.json`)
      .then((res) => (res.ok ? res.json() : []))
      .then((json) => {
        if (Array.isArray(json)) {
          setOverlays(
            json.map((o: any) => ({
              id: o.id || `${Date.now()}-${Math.random()}`,
              page: o.page,
              x: o.x,
              y: o.y,
              w: o.w,
              h: o.h,
              href: o.href ?? '',
              title: o.title ?? '',
            }))
          )
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [slug, version])

  const startDraw = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!containerRef.current) return
    const rect = containerRef.current.getBoundingClientRect()
    const startX = (e.clientX - rect.left) / rect.width
    const startY = (e.clientY - rect.top) / rect.height
    draftRef.current = { x: startX, y: startY, w: 0, h: 0 }
  }

  const onMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!containerRef.current || !draftRef.current) return
    const rect = containerRef.current.getBoundingClientRect()
    const curX = (e.clientX - rect.left) / rect.width
    const curY = (e.clientY - rect.top) / rect.height
    draftRef.current = {
      x: Math.min(curX, draftRef.current.x),
      y: Math.min(curY, draftRef.current.y),
      w: Math.abs(curX - draftRef.current.x),
      h: Math.abs(curY - draftRef.current.y),
    }
  }

  const finishDraw = () => {
    if (!draftRef.current) return
    const rect = { ...draftRef.current }
    if (rect.w < 0.01) rect.w = 0.05
    if (rect.h < 0.01) rect.h = 0.05
    setModal({ rect })
    draftRef.current = null
  }

  useEffect(() => {
    const onMoveDoc = (e: MouseEvent) => {
      if (!dragging || !containerRef.current) return
      const rect = containerRef.current.getBoundingClientRect()
      const curX = (e.clientX - rect.left) / rect.width
      const curY = (e.clientY - rect.top) / rect.height
      setOverlays((prev) =>
        prev.map((ov) => {
          if (ov.id !== dragging.id) return ov
          if (dragging.mode === 'move') {
            const dx = curX - dragging.startX
            const dy = curY - dragging.startY
            return {
              ...ov,
              x: Math.max(0, Math.min(1 - ov.w, dragging.orig.x + dx)),
              y: Math.max(0, Math.min(1 - ov.h, dragging.orig.y + dy)),
            }
          }
          const newW = Math.max(0.02, dragging.orig.w + (curX - dragging.startX))
          const newH = Math.max(0.02, dragging.orig.h + (curY - dragging.startY))
          return {
            ...ov,
            w: Math.min(1 - ov.x, newW),
            h: Math.min(1 - ov.y, newH),
          }
        })
      )
    }
    const onUp = () => setDragging(null)
    window.addEventListener('mousemove', onMoveDoc)
    window.addEventListener('mouseup', onUp)
    return () => {
      window.removeEventListener('mousemove', onMoveDoc)
      window.removeEventListener('mouseup', onUp)
    }
  }, [dragging])

  const createOverlay = async () => {
    if (!modal?.rect) return
    const rect = modal.rect
    const clamped = {
      x: Math.max(0, Math.min(1, rect.x)),
      y: Math.max(0, Math.min(1, rect.y)),
      w: Math.max(0, Math.min(1, rect.w)),
      h: Math.max(0, Math.min(1, rect.h)),
    }

    const payload = { href: form.href, title: form.title }

    const overlay: OverlayItem = {
      id: `${Date.now()}-${Math.random()}`,
      page,
      ...clamped,
      href: payload.href ?? '',
      title: payload.title ?? '',
    }
    setOverlays((prev) => [...prev, overlay])
    setModal(null)
    setForm({ href: '', title: '' })
  }

  const deleteOverlay = (id: string) => setOverlays((prev) => prev.filter((o) => o.id !== id))

  const saveToFile = async () => {
    await fetch('/api/admin/overlays/custom', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ slug, version, overlays }),
    })
  }

  if (!currentPage) return <div className="panel">No manifest/pages available for overlays.</div>

  return (
    <div className="grid gap-3 md:grid-cols-[2fr_1fr]">
      <div className="panel space-y-3">
        <div className="flex items-center gap-2">
          <label className="text-sm text-slate-400">Page</label>
          <select
            className="input w-24"
            value={page}
            onChange={(e) => {
              setPage(Number(e.target.value))
            }}
          >
            {pages.map((p) => (
              <option key={p.index} value={p.index}>
                {p.index}
              </option>
            ))}
          </select>
          <span className="text-sm text-slate-500">{pageOverlays.length} overlays</span>
          <button className="btn ml-auto" type="button" onClick={saveToFile}>
            Save overlays
          </button>
        </div>
        {loading && <div className="text-sm text-slate-400">Loading existing overlays...</div>}
        <div
          ref={containerRef}
          className="relative overflow-hidden rounded-xl border border-slate-800 bg-slate-900"
          onMouseDown={startDraw}
          onMouseMove={onMove}
          onMouseUp={finishDraw}
          style={{ aspectRatio: currentPage.width && currentPage.height ? `${currentPage.width}/${currentPage.height}` : '3/4' }}
        >
          <img src={currentPage.src} alt={`Page ${page}`} className="h-full w-full object-contain" draggable={false} />
          {pageOverlays.map((ov) => (
          <div
            key={ov.id}
            className="absolute border border-emerald-400/80 bg-emerald-300/10"
            style={{
              left: `${ov.x * 100}%`,
              top: `${ov.y * 100}%`,
              width: `${ov.w * 100}%`,
              height: `${ov.h * 100}%`,
            }}
            onMouseDown={(e) => {
              e.stopPropagation()
              const rect = containerRef.current?.getBoundingClientRect()
              if (!rect) return
              const startX = (e.clientX - rect.left) / rect.width
              const startY = (e.clientY - rect.top) / rect.height
              setDragging({ id: ov.id, mode: 'move', startX, startY, orig: ov })
            }}
          >
            <div
              className="absolute right-0 bottom-0 h-3 w-3 bg-emerald-400 cursor-se-resize"
              onMouseDown={(e) => {
                e.stopPropagation()
                const rect = containerRef.current?.getBoundingClientRect()
                if (!rect) return
                const startX = (e.clientX - rect.left) / rect.width
                const startY = (e.clientY - rect.top) / rect.height
                setDragging({ id: ov.id, mode: 'resize', startX, startY, orig: ov })
              }}
            />
          </div>
        ))}
        </div>
        <div className="text-xs text-slate-500">Click and drag on the preview to draw a hotspot. Release to open the overlay modal.</div>
      </div>

      <div className="panel space-y-3">
        <div className="text-sm text-slate-400">Overlays on this page</div>
        <div className="space-y-2 max-h-[420px] overflow-auto pr-1">
      {pageOverlays.map((ov) => (
        <div key={ov.id} className="rounded-xl border border-slate-800 p-3 bg-slate-900/60 space-y-2">
          <div className="flex items-center justify-between text-sm">
            <div className="font-semibold">Link</div>
            <button className="btn" type="button" onClick={() => deleteOverlay(ov.id)}>
              Delete
            </button>
          </div>
          {ov.href && <div className="text-xs text-slate-300 truncate">URL: {ov.href}</div>}
          {ov.title && <div className="text-xs text-slate-300">Title: {ov.title}</div>}
          <div className="text-xs text-slate-500">
            x:{ov.x.toFixed(2)} y:{ov.y.toFixed(2)} w:{ov.w.toFixed(2)} h:{ov.h.toFixed(2)}
          </div>
        </div>
      ))}
      {pageOverlays.length === 0 && <div className="text-sm text-slate-500">No overlays yet on this page.</div>}
        </div>
      </div>

      {modal?.rect && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/60">
          <div className="panel max-w-lg w-full space-y-3">
            <div className="flex items-center justify-between">
              <div className="text-lg font-semibold">Create overlay (page {page})</div>
              <button className="btn" type="button" onClick={() => setModal(null)}>
                Close
              </button>
            </div>
            <div className="grid gap-2">
              <label className="space-y-1">
                <div className="text-sm text-slate-400">URL</div>
                <input className="input w-full" value={form.href} onChange={(e) => setForm((p) => ({ ...p, href: e.target.value }))} />
              </label>
              <label className="space-y-1">
                <div className="text-sm text-slate-400">Title (optional)</div>
                <input className="input w-full" value={form.title} onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))} />
              </label>
            </div>
            <div className="flex justify-end gap-2">
              <button className="btn" type="button" onClick={createOverlay}>
                Save overlay
              </button>
              <button className="btn" type="button" onClick={() => setModal(null)}>
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
