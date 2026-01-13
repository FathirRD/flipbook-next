export type BookStatus = 'draft' | 'published'

export type FitMode = 'page' | 'width' | 'height'

export type TocItem = {
  id: string
  label: string
  page: number
}

export type BookSettings = {
  general: {
    description?: string
    allowPublic?: boolean
  }
  layout: {
    showCover: boolean
    spreadThreshold: number
  }
  controls: {
    allowDownload: boolean
    startPage: number
    fitMode: FitMode
  }
  toc: TocItem[]
}

export type BookVersion = {
  id: string
  version: string
  createdAt: string
  manifestUrl: string
  overlaysUrl: string
  thumbUrl: string
  pageCount: number
  assetsBaseUrl: string
  isLatestPublished: boolean
  summary: {
    width: number
    height: number
  }
  settings: BookSettings
}

export type BookRecord = {
  id: string
  title: string
  slug: string
  status: BookStatus
  sourcePdf?: string
  createdAt: string
  updatedAt: string
  latestVersion?: BookVersion
  draftVersion?: BookVersion
  settings: BookSettings
}
