'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { loadViewerData } from '@/modules/viewer/loader'
import { FitMode } from '@/modules/viewer/types'
import { computeFitScale, clampPage } from '@/modules/viewer/utils'
import { preloadImage, useElementSize, useFullscreen } from '@/modules/viewer/hooks'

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
  const searchParams = useSearchParams()
  const pathname = usePathname()
  const router = useRouter()
  const { ref: stageRef, size: stageSize } = useElementSize<HTMLDivElement>()
  const viewerRef = useRef<HTMLDivElement>(null)
  const { isFullscreen, enter, exit } = useFullscreen(viewerRef)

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
  }, [slug])

  useEffect(() => {
    if (!data || !pathname) return
    const params = new URLSearchParams(searchParams.toString())
    params.set('page', String(page))
    router.replace(`${pathname}?${params.toString()}`)
  }, [page, data, pathname, router, searchParams])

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
  }

  const handlePageSubmit = () => gotoPage(Number(pendingPage))

  const toggleFullscreen = () => (isFullscreen ? exit() : enter())

  if (loading) return <div className="panel">Loading viewer…</div>
  if (error) return <div className="panel">Failed to load: {error}</div>
  if (!data || !manifest) return <div className="panel">No book data.</div>

  const currentPage = manifest.pages[page - 1]

  return (
    <div className="viewer" ref={viewerRef}>
      <div className="viewer-header panel">
        <div>
          <div className="text-sm text-slate-400">
            {data.slug} • {data.latestVersion}
          </div>
          <div className="text-lg font-semibold">{manifest.title}</div>
        </div>
        <div className="viewer-actions">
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
          <button className="btn" type="button" onClick={() => gotoPage(page - 1)} aria-label="Previous page" disabled={page === 1}>
            ◀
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
          <button className="btn" type="button" onClick={() => gotoPage(page + 1)} aria-label="Next page" disabled={page === manifest.pageCount}>
            ▶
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
            <div className="overlay-layer">
              {overlays.map((ov) => {
                const left = ov.x * rendered.width
                const top = ov.y * rendered.height
                const width = ov.w * rendered.width
                const height = ov.h * rendered.height
                const content =
                  ov.type === 'text' ? (
                    <div className="overlay-text">{ov.text}</div>
                  ) : ov.type === 'image' ? (
                    <img src={ov.imageSrc} alt="overlay" />
                  ) : (
                    <div className="overlay-link">Link</div>
                  )

                if (ov.type === 'link' && ov.href) {
                  return (
                    <a
                      key={ov.id}
                      href={ov.href}
                      target="_blank"
                      rel="noreferrer"
                      className="overlay link"
                      style={{ left, top, width, height }}
                    >
                      {content}
                    </a>
                  )
                }

                return (
                  <div
                    key={ov.id}
                    className={`overlay ${ov.type}`}
                    style={{
                      left,
                      top,
                      width,
                      height,
                    }}
                  >
                    {content}
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
