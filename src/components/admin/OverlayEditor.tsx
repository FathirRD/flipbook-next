 'use client'

import { useMemo, useRef, useState } from 'react'
import { OverlayElement } from '@/modules/overlays/types'
import { ManifestPage } from '@/modules/publish/types'

type OverlayAdmin = {
  id: string
  page: number
  x: number
  y: number
  w: number
  h: number
  type: string
  payload?: any
  enabled: boolean
}

type Props = {
  bookId: string
  pages: ManifestPage[]
  initial: OverlayAdmin[]
}

type DraftRect = { x: number; y: number; w: number; h: number } | null

export default function OverlayEditor({ bookId, pages, initial }: Props) {
  const [page, setPage] = useState(1)
  const [overlays, setOverlays] = useState<OverlayAdmin[]>(initial)
  const [modal, setModal] = useState<{ rect: DraftRect } | null>(null)
  const [form, setForm] = useState({ type: 'link', href: '', title: '', body: '', imageSrc: '' })
  const containerRef = useRef<HTMLDivElement>(null)
  const draftRef = useRef<DraftRect>(null)
  const [uploading, setUploading] = useState(false)

  const currentPage = pages.find((p) => p.index === page)
  const pageOverlays = overlays.filter((o) => o.page === page)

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

  const createOverlay = async () => {
    if (!modal?.rect) return
    const rect = modal.rect
    const clamped = {
      x: Math.max(0, Math.min(1, rect.x)),
      y: Math.max(0, Math.min(1, rect.y)),
      w: Math.max(0, Math.min(1, rect.w)),
      h: Math.max(0, Math.min(1, rect.h)),
    }

    const payload =
      form.type === 'link'
        ? { href: form.href, title: form.title }
        : form.type === 'text'
        ? { title: form.title, body: form.body }
        : { imageSrc: form.imageSrc, title: form.title }

    const res = await fetch('/api/admin/overlays', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        bookId,
        page,
        ...clamped,
        type: form.type,
        payload,
        enabled: true,
      }),
    })
    const json = await res.json()
    if (json.ok) {
      setOverlays((prev) => [...prev, { ...json.overlay, payload }])
      setModal(null)
      setForm({ type: 'link', href: '', title: '', body: '', imageSrc: '' })
    }
  }

  const toggleOverlay = async (id: string, enabled: boolean) => {
    await fetch('/api/admin/overlays', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, enabled }),
    })
    setOverlays((prev) => prev.map((o) => (o.id === id ? { ...o, enabled } : o)))
  }

  const deleteOverlay = async (id: string) => {
    await fetch(`/api/admin/overlays?id=${id}`, { method: 'DELETE' })
    setOverlays((prev) => prev.filter((o) => o.id !== id))
  }

  const uploadImage = async (file: File) => {
    const formData = new FormData()
    formData.append('file', file)
    formData.append('bookId', bookId)
    setUploading(true)
    try {
      const res = await fetch('/api/admin/upload', { method: 'POST', body: formData })
      const json = await res.json()
      if (json.ok) setForm((p) => ({ ...p, imageSrc: json.url }))
    } finally {
      setUploading(false)
    }
  }

  if (!currentPage) {
    return <div className="panel">No manifest/pages available for overlays.</div>
  }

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
        </div>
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
            <button
              key={ov.id}
              type="button"
              className={`absolute border ${ov.enabled ? 'border-emerald-400/80 bg-emerald-300/10' : 'border-slate-700 bg-slate-700/40'}`}
              style={{
                left: `${ov.x * 100}%`,
                top: `${ov.y * 100}%`,
                width: `${ov.w * 100}%`,
                height: `${ov.h * 100}%`,
              }}
              onClick={(e) => {
                e.stopPropagation()
                setModal({ rect: { x: ov.x, y: ov.y, w: ov.w, h: ov.h } })
                setForm({
                  type: ov.type,
                  href: ov.payload?.href ?? '',
                  title: ov.payload?.title ?? '',
                  body: ov.payload?.body ?? '',
                  imageSrc: ov.payload?.imageSrc ?? '',
                })
              }}
              title={ov.type}
            />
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
                <div className="font-semibold capitalize">{ov.type}</div>
                <label className="flex items-center gap-2 text-xs text-slate-400">
                  <input type="checkbox" checked={ov.enabled} onChange={(e) => toggleOverlay(ov.id, e.target.checked)} />
                  Enabled
                </label>
              </div>
              {ov.payload?.href && <div className="text-xs text-slate-300 truncate">Link: {ov.payload.href}</div>}
              {ov.payload?.title && <div className="text-xs text-slate-300">Title: {ov.payload.title}</div>}
              {ov.payload?.body && <div className="text-xs text-slate-300 line-clamp-2">Text: {ov.payload.body}</div>}
              {ov.payload?.imageSrc && (
                <div className="text-xs text-slate-300">
                  Image: <span className="break-all">{ov.payload.imageSrc}</span>
                </div>
              )}
              <button className="btn" type="button" onClick={() => deleteOverlay(ov.id)}>
                Delete
              </button>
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
                <div className="text-sm text-slate-400">Type</div>
                <select className="input w-full" value={form.type} onChange={(e) => setForm((p) => ({ ...p, type: e.target.value }))}>
                  <option value="link">Link</option>
                  <option value="text">Text</option>
                  <option value="image">Image</option>
                </select>
              </label>
              {form.type === 'link' && (
                <>
                  <label className="space-y-1">
                    <div className="text-sm text-slate-400">URL</div>
                    <input className="input w-full" value={form.href} onChange={(e) => setForm((p) => ({ ...p, href: e.target.value }))} />
                  </label>
                  <label className="space-y-1">
                    <div className="text-sm text-slate-400">Title (optional)</div>
                    <input className="input w-full" value={form.title} onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))} />
                  </label>
                </>
              )}
              {form.type === 'text' && (
                <>
                  <label className="space-y-1">
                    <div className="text-sm text-slate-400">Title</div>
                    <input className="input w-full" value={form.title} onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))} />
                  </label>
                  <label className="space-y-1">
                    <div className="text-sm text-slate-400">Body</div>
                    <textarea className="input w-full" rows={3} value={form.body} onChange={(e) => setForm((p) => ({ ...p, body: e.target.value }))} />
                  </label>
                </>
              )}
              {form.type === 'image' && (
                <>
                  <label className="space-y-1">
                    <div className="text-sm text-slate-400">Image URL</div>
                    <input className="input w-full" value={form.imageSrc} onChange={(e) => setForm((p) => ({ ...p, imageSrc: e.target.value }))} />
                  </label>
                  <label className="space-y-1">
                    <div className="text-sm text-slate-400">Upload image</div>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => {
                        const file = e.target.files?.[0]
                        if (file) uploadImage(file)
                      }}
                    />
                    {uploading && <div className="text-xs text-slate-400">Uploading…</div>}
                  </label>
                </>
              )}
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
