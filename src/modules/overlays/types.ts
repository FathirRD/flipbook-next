export type NormalizedBox = {
  x: number
  y: number
  w: number
  h: number
}

export type OverlayElement = NormalizedBox & {
  id: string
  page: number
  type: 'link' | 'text' | 'image'
  rotation?: number
  href?: string
  text?: string
  color?: string
  background?: string
  align?: 'left' | 'center' | 'right'
  imageSrc?: string
}
