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
  const overlays = await fetchJSON<OverlayElement[]>(latest.overlays).catch(() => [])

  return {
    slug,
    manifest,
    overlays,
    latestVersion: latest.version,
  }
}
