import { FitMode } from './types'

type Size = { width: number; height: number }

export function computeFitScale(fitMode: FitMode, container: Size, page: Size) {
  if (container.width === 0 || container.height === 0) return 1
  if (page.width === 0 || page.height === 0) return 1
  const widthScale = container.width / page.width
  const heightScale = container.height / page.height

  switch (fitMode) {
    case 'width':
      return widthScale
    case 'height':
      return heightScale
    default:
      return Math.min(widthScale, heightScale)
  }
}

export function clampPage(page: number, total: number) {
  if (page < 1) return 1
  if (page > total) return total
  return page
}
