'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { loadViewerData } from '@/modules/viewer/loader'
import { FitMode } from '@/modules/viewer/types'
import { computeFitScale, clampPage } from '@/modules/viewer/utils'
import { preloadImage, useElementSize, useFullscreen } from '@/modules/viewer/hooks'
import { FlipBookView, FlipBookHandle } from './FlipBookView'
import { OverlayElement } from '@/modules/overlays/types'

type ViewerProps = {
  slug: string
}

const minZoom = 0.4
const maxZoom = 2.5
const zoomStep = 0.1

export default function Viewer({ slug }: ViewerProps) {
  const [data, setData] = useState<Awaited<ReturnType<typeof loadViewerData>> | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [fitMode, setFitMode] = useState<FitMode>('page')
  const [zoom, setZoom] = useState(1)
  const [page, setPage] = useState(1)
  const [pendingPage, setPendingPage] = useState('1')
  const [thumbsOpen, setThumbsOpen] = useState(true)
  const envDefaultMode = (process.env.NEXT_PUBLIC_DEFAULT_VIEW_MODE as 'reader' | 'flip') || 'flip'
  const [viewMode, setViewMode] = useState<'reader' | 'flip'>(envDefaultMode === 'reader' ? 'reader' : 'flip')
  const [activeOverlay, setActiveOverlay] = useState<OverlayElement | null>(null)
  const searchParams = useSearchParams()
  const pathname = usePathname()
  const router = useRouter()
  const { ref: stageRef, size: stageSize } = useElementSize<HTMLDivElement>()
  const viewerRef = useRef<HTMLDivElement>(null)
  const { isFullscreen, enter, exit } = useFullscreen(viewerRef)
  const flipRef = useRef<FlipBookHandle>(null)

  useEffect(() => {
    let active = true
    setLoading(true)
    setError(null)

    loadViewerData(slug)
      .then((payload) => {
        if (!active) return
        setData(payload)
        const fromUrl = Number(searchParams.get('page'))
        const start = clampPage(isNaN(fromUrl) ? 1 : fromUrl, payload.manifest.pageCount)
        setPage(start)
        setPendingPage(String(start))
        payload.manifest.pages.slice(0, 2).forEach((p) => preloadImage(p.src).catch(() => null))

        const resolveMode = () => {
          const queryMode = searchParams.get('mode')
          if (queryMode === 'reader' || queryMode === 'flip') return queryMode
          const stored = typeof window !== 'undefined' ? localStorage.getItem(`viewMode:${payload.slug}`) : null
          if (stored === 'reader' || stored === 'flip') return stored
          const prefersReduced =
            typeof window !== 'undefined' ? window.matchMedia('(prefers-reduced-motion: reduce)').matches : false
          const smallScreen = typeof window !== 'undefined' ? window.innerWidth < 768 : false
          if (prefersReduced || smallScreen) return 'reader'
          if (payload.defaultMode === 'reader' || payload.defaultMode === 'flip') return payload.defaultMode
          return envDefaultMode === 'reader' ? 'reader' : 'flip'
        }

        setViewMode(resolveMode())
        setLoading(false)
      })
      .catch((err) => {
        if (!active) return
        setError(err.message)
        setLoading(false)
      })

    return () => {
      active = false
    }
  }, [slug, searchParams, envDefaultMode])

  useEffect(() => {
    if (!data || !pathname) return
    const params = new URLSearchParams(searchParams.toString())
    params.set('page', String(page))
    if (viewMode === 'flip') {
      params.set('mode', 'flip')
    } else {
      params.set('mode', 'reader')
    }
    if (typeof window !== 'undefined') {
      localStorage.setItem(`viewMode:${data.slug}`, viewMode)
    }
    router.replace(`${pathname}?${params.toString()}`)
  }, [page, viewMode, data, pathname, router, searchParams])

  useEffect(() => {
    if (!data) return
    const nearby = [page, page + 1, page - 1].filter((idx) => idx >= 1 && idx <= data.manifest.pageCount)
    nearby.forEach((idx) => {
      const src = data.manifest.pages[idx - 1]?.src
      if (src) preloadImage(src).catch(() => null)
    })
  }, [page, data])

  const manifest = data?.manifest
  const pageSize = useMemo(
    () =>
      manifest
        ? {
            width: manifest.pageWidth,
            height: manifest.pageHeight,
          }
        : { width: 1, height: 1 },
    [manifest]
  )

  const fitScale = useMemo(() => computeFitScale(fitMode, stageSize, pageSize), [fitMode, stageSize, pageSize])
  const safeZoom = useMemo(() => Math.min(maxZoom, Math.max(minZoom, zoom)), [zoom])
  const scale = useMemo(() => fitScale * safeZoom, [fitScale, safeZoom])

  const rendered = useMemo(
    () => ({
      width: pageSize.width * scale,
      height: pageSize.height * scale,
    }),
    [pageSize, scale]
  )

  const overlays = useMemo(() => data?.overlays.filter((o) => o.page === page) ?? [], [data, page])

  const onZoom = (delta: number) => setZoom((z) => Number(Math.min(maxZoom, Math.max(minZoom, z + delta)).toFixed(2)))
  const onFit = (mode: FitMode) => {
    setFitMode(mode)
    setZoom(1)
  }

  const gotoPage = (next: number) => {
    if (!manifest) return
    const bounded = clampPage(next, manifest.pageCount)
    setPage(bounded)
    setPendingPage(String(bounded))
    if (viewMode === 'flip') {
      flipRef.current?.turnToPage(bounded)
    }
  }

  const handlePageSubmit = () => gotoPage(Number(pendingPage))

  const toggleFullscreen = () => (isFullscreen ? exit() : enter())

  if (loading) return <div className="panel">Loading viewer...</div>
  if (error) return <div className="panel">Failed to load: {error}</div>
  if (!data || !manifest) return <div className="panel">No book data.</div>

  const currentPage = manifest.pages[page - 1]
  const renderOverlayButton = (ov: OverlayElement, renderedWidth: number, renderedHeight: number) => {
    const left = ov.x * renderedWidth
    const top = ov.y * renderedHeight
    const width = ov.w * renderedWidth
    const height = ov.h * renderedHeight
    return (
      <button
        key={ov.id}
        type="button"
        className={`overlay ${ov.type}`}
        style={{
          left,
          top,
          width,
          height,
        }}
        onClick={() => setActiveOverlay(ov)}
      >
        {ov.type === 'text' ? (
          <div className="overlay-text">{ov.title ?? ov.text ?? 'Text'}</div>
        ) : ov.type === 'image' ? (
          <div className="overlay-link">Image</div>
        ) : (
          <div className="overlay-link">Link</div>
        )}
      </button>
    )
  }

  return (
    <div className="viewer" ref={viewerRef}>
      <div className="viewer-header panel">
        <div>
          <div className="text-sm text-slate-400">
            {data.slug} - {data.latestVersion}
          </div>
          <div className="text-lg font-semibold">{manifest.title}</div>
        </div>
        <div className="viewer-actions">
          <button className="btn" type="button" onClick={() => setViewMode('reader')} aria-label="Reader mode" data-active={viewMode === 'reader'}>
            Reader
          </button>
          <button className="btn" type="button" onClick={() => setViewMode('flip')} aria-label="Flip mode" data-active={viewMode === 'flip'}>
            Flip
          </button>
          <button className="btn" type="button" onClick={() => onFit('page')} aria-label="Fit page" data-active={fitMode === 'page'}>
            Fit Page
          </button>
          <button className="btn" type="button" onClick={() => onFit('width')} aria-label="Fit width" data-active={fitMode === 'width'}>
            Fit Width
          </button>
          <button className="btn" type="button" onClick={() => onFit('height')} aria-label="Fit height" data-active={fitMode === 'height'}>
            Fit Height
          </button>
          <button className="btn" type="button" onClick={() => onZoom(-zoomStep)} aria-label="Zoom out">
            -
          </button>
          <button className="btn" type="button" onClick={() => onZoom(zoomStep)} aria-label="Zoom in">
            +
          </button>
          <div className="text-sm text-slate-300 min-w-[64px] text-center">{(scale * 100).toFixed(0)}%</div>
          <button
            className="btn"
            type="button"
            onClick={() => (viewMode === 'flip' ? flipRef.current?.flipPrev() : gotoPage(page - 1))}
            aria-label="Previous page"
            disabled={page === 1}
          >
            {'<'}
          </button>
          <div className="viewer-page-input">
            <input
              className="input w-20 rounded-lg border border-slate-800 bg-slate-900/70 px-2 py-1"
              type="number"
              min={1}
              max={manifest.pageCount}
              value={pendingPage}
              onChange={(e) => setPendingPage(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handlePageSubmit()}
              onBlur={handlePageSubmit}
            />
            <span className="text-sm text-slate-400">/ {manifest.pageCount}</span>
          </div>
          <button
            className="btn"
            type="button"
            onClick={() => (viewMode === 'flip' ? flipRef.current?.flipNext() : gotoPage(page + 1))}
            aria-label="Next page"
            disabled={page === manifest.pageCount}
          >
            {'>'}
          </button>
          <button className="btn" type="button" onClick={() => setThumbsOpen((v) => !v)} aria-label="Toggle thumbnails">
            {thumbsOpen ? 'Hide thumbs' : 'Show thumbs'}
          </button>
          <button className="btn" type="button" onClick={toggleFullscreen} aria-label="Toggle fullscreen">
            {isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
          </button>
        </div>
      </div>

      <div className="viewer-body" style={{ gridTemplateColumns: thumbsOpen ? '260px 1fr' : '1fr' }}>
        {thumbsOpen && (
          <aside className="viewer-thumbs panel">
            <div className="text-sm text-slate-400 mb-2">Thumbnails</div>
            <div className="viewer-thumbs-grid">
              {manifest.pages.map((p) => (
                <button key={p.index} className={`thumb ${p.index === page ? 'active' : ''}`} type="button" onClick={() => gotoPage(p.index)}>
                  <img src={p.thumb} alt={`Page ${p.index}`} loading="lazy" />
                  <span>Page {p.index}</span>
                </button>
              ))}
            </div>
          </aside>
        )}

        <div className="viewer-stage panel" ref={stageRef}>
          {viewMode === 'flip' ? (
            <FlipBookView
              ref={flipRef}
              pages={manifest.pages}
              overlays={data.overlays}
              page={page}
              pageWidth={manifest.pageWidth}
              pageHeight={manifest.pageHeight}
              onSelectOverlay={(ov) => setActiveOverlay(ov)}
              onPageChange={(p) => {
                if (p !== page) {
                  setPage(p)
                  setPendingPage(String(p))
                }
              }}
            />
          ) : (
            <div
              className="page-wrapper"
              style={{
                width: rendered.width,
                height: rendered.height,
              }}
            >
              <img
                key={currentPage.src}
                src={currentPage.src}
                alt={`Page ${page}`}
                style={{ width: '100%', height: '100%', objectFit: 'contain', borderRadius: 12 }}
              />
              <div className="overlay-layer">{overlays.map((ov) => renderOverlayButton(ov, rendered.width, rendered.height))}</div>
            </div>
          )}
        </div>
      </div>
      {activeOverlay && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/60">
          <div className="panel max-w-lg w-full space-y-3">
            <div className="flex items-center justify-between">
              <div className="text-lg font-semibold capitalize">{activeOverlay.type}</div>
              <button className="btn" type="button" onClick={() => setActiveOverlay(null)}>
                Close
              </button>
            </div>
            {activeOverlay.title && <div className="text-slate-100 font-semibold">{activeOverlay.title}</div>}
            {(activeOverlay.body || activeOverlay.text) && (
              <div className="text-slate-300 whitespace-pre-wrap">{activeOverlay.body ?? activeOverlay.text}</div>
            )}
            {activeOverlay.type === 'image' && activeOverlay.imageSrc && (
              <img src={activeOverlay.imageSrc} alt="overlay" className="rounded-lg max-h-[360px] object-contain" />
            )}
            {activeOverlay.type === 'link' && activeOverlay.href && (
              <div className="flex items-center justify-between">
                <div className="text-slate-300 break-all">{activeOverlay.href}</div>
                <a
                  className="btn"
                  href={activeOverlay.href}
                  target={activeOverlay.href.startsWith('?page=') ? undefined : '_blank'}
                  rel={activeOverlay.href.startsWith('?page=') ? undefined : 'noreferrer'}
                >
                  {activeOverlay.href.startsWith('?page=') ? 'Go to page' : 'Open'}
                </a>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
