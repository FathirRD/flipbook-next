import { BookRecord, BookStatus, BookVersion, BookSettings } from './types'

export const defaultSettings: BookSettings = {
  general: { allowPublic: true },
  layout: { showCover: true, spreadThreshold: 900 },
  controls: { allowDownload: false, startPage: 1, fitMode: 'page' },
  toc: [
    { id: 'cover', label: 'Cover', page: 1 },
    { id: 'feature', label: 'Feature', page: 2 },
  ],
}

const demoVersion: BookVersion = {
  id: 'bv_demo_v1',
  version: 'v1',
  createdAt: '2026-01-13T00:00:00.000Z',
  manifestUrl: '/books/demo-magazine/v1/manifest.json',
  overlaysUrl: '/books/demo-magazine/v1/overlays.json',
  thumbUrl: '/books/demo-magazine/v1/thumb.webp',
  pageCount: 3,
  assetsBaseUrl: '/books/demo-magazine/v1',
  isLatestPublished: true,
  summary: {
    width: 1200,
    height: 1600,
  },
  settings: defaultSettings,
}

export const initialBooks: BookRecord[] = [
  {
    id: 'book_demo',
    title: 'Demo Magazine',
    slug: 'demo-magazine',
    status: 'published',
    sourcePdf: '/sample.pdf',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-10T00:00:00.000Z',
    latestVersion: demoVersion,
    draftVersion: demoVersion,
    settings: defaultSettings,
  },
]

export function statusPill(status: BookStatus) {
  return status === 'published' ? 'success' : 'warning'
}

export function cloneBook(book: BookRecord): BookRecord {
  return structuredClone(book)
}
