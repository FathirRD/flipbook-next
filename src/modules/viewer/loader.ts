import { ViewerData } from './types'
import { BookManifest } from '../publish/types'
import { OverlayElement } from '../overlays/types'

type LatestDescriptor = {
  slug: string
  title: string
  version: string
  manifest: string
  overlays: string
  thumb: string
  pageCount: number
  defaultMode?: 'reader' | 'flip'
}

async function fetchJSON<T>(url: string): Promise<T> {
  const res = await fetch(url, { cache: 'force-cache' })
  if (!res.ok) throw new Error(`Failed to load ${url}`)
  return res.json() as Promise<T>
}

export async function loadViewerData(slug: string): Promise<ViewerData> {
  const latestUrl = `/books/${slug}/latest.json`
  const latest = await fetchJSON<LatestDescriptor>(latestUrl)
  const manifest = await fetchJSON<BookManifest>(latest.manifest)
  const overlaysBase =
    manifest.pages[0]?.src?.includes('/pages/') ? manifest.pages[0].src.split('/pages/')[0] : latest.overlays.replace(/\/overlays\.json$/, '')
  const overlays = await fetchJSON<OverlayElement[]>(latest.overlays).catch(() => [])
  const customOverlays = await fetchJSON<OverlayElement[]>(`${overlaysBase}/overlays.custom.json`).catch(() => [])
  const pdfOverlays = overlays.map((o) => ({ ...o, source: (o.source ?? 'pdf') as const }))
  const custom = customOverlays.map((o) => ({ ...o, source: (o.source ?? 'custom') as const }))
  const merged = [...pdfOverlays, ...custom]

  return {
    slug,
    manifest,
    overlays: merged,
    latestVersion: latest.version,
    defaultMode: latest.defaultMode,
  }
}
