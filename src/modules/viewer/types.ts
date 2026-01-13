import { BookManifest } from '../publish/types'
import { OverlayElement } from '../overlays/types'

export type FitMode = 'page' | 'width' | 'height'

export type ViewerData = {
  slug: string
  manifest: BookManifest
  overlays: OverlayElement[]
  latestVersion: string
}

export type ViewerControlsState = {
  page: number
  zoom: number
  fitMode: FitMode
  isFullscreen: boolean
  thumbsOpen: boolean
}
