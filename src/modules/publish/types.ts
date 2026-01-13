import { OverlayElement } from '../overlays/types'
import { TocItem } from '../books/types'

export type ManifestPage = {
  index: number
  src: string
  thumb: string
  width: number
  height: number
  byteSize?: number
}

export type BookManifest = {
  slug: string
  title: string
  version: string
  pageCount: number
  pageWidth: number
  pageHeight: number
  createdAt: string
  thumb: string
  manifestUrl?: string
  pages: ManifestPage[]
  toc: TocItem[]
}

export type PublishBundle = {
  manifest: BookManifest
  overlays: OverlayElement[]
}
