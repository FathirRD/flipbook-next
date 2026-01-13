import { BookRecord, BookVersion } from '../books/types'
import { BookManifest, PublishBundle } from './types'

const nowIso = () => new Date().toISOString()

export function buildVersionFromManifest(book: BookRecord, manifest: BookManifest): BookVersion {
  return {
    id: `ver_${book.id}_${manifest.version}`,
    version: manifest.version,
    createdAt: manifest.createdAt ?? nowIso(),
    manifestUrl: manifest.manifestUrl ?? `/books/${book.slug}/${manifest.version}/manifest.json`,
    overlaysUrl: `/books/${book.slug}/${manifest.version}/overlays.json`,
    thumbUrl: manifest.thumb,
    pageCount: manifest.pageCount,
    assetsBaseUrl: `/books/${book.slug}/${manifest.version}`,
    isLatestPublished: true,
    summary: { width: manifest.pageWidth, height: manifest.pageHeight },
    settings: book.settings,
  }
}

export function buildPlaceholderBundle(book: BookRecord, versionTag?: string): PublishBundle {
  const version = versionTag ?? `v${Date.now().toString(36)}`
  const base = `/books/${book.slug}/${version}`

  const manifest: BookManifest = {
    slug: book.slug,
    title: book.title,
    version,
    pageCount: book.latestVersion?.pageCount ?? 1,
    pageWidth: book.latestVersion?.summary.width ?? 1200,
    pageHeight: book.latestVersion?.summary.height ?? 1600,
    createdAt: nowIso(),
    thumb: `${base}/thumb.webp`,
    pages: book.latestVersion?.manifestUrl
      ? book.latestVersion?.pageCount
        ? Array.from({ length: book.latestVersion.pageCount }, (_, i) => {
            const index = i + 1
            const padded = String(index).padStart(4, '0')
            return {
              index,
              src: `${base}/pages/page-${padded}.webp`,
              thumb: `${base}/pages/page-${padded}.webp`,
              width: book.latestVersion?.summary.width ?? 1200,
              height: book.latestVersion?.summary.height ?? 1600,
            }
          })
        : []
      : [
          {
            index: 1,
            src: `${base}/pages/page-0001.webp`,
            thumb: `${base}/pages/page-0001.webp`,
            width: 1200,
            height: 1600,
          },
        ],
    toc: book.settings.toc,
    // Not persisted at runtime; stored here to make the admin UI feel realistic.
    manifestUrl: `${base}/manifest.json`,
  } as BookManifest & { manifestUrl?: string }

  return {
    manifest,
    overlays: [],
  }
}
