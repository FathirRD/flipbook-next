import { useEffect, useRef, useState, type RefObject } from 'react'

export function useElementSize<T extends HTMLElement>() {
  const ref = useRef<T | null>(null)
  const [size, setSize] = useState({ width: 0, height: 0 })

  useEffect(() => {
    if (!ref.current) return
    const observer = new ResizeObserver((entries) => {
      const entry = entries[0]
      setSize({
        width: entry.contentRect.width,
        height: entry.contentRect.height,
      })
    })
    observer.observe(ref.current)
    return () => observer.disconnect()
  }, [])

  return { ref, size }
}

export function useFullscreen(targetRef: RefObject<HTMLElement>) {
  const [isFullscreen, setIsFullscreen] = useState(false)

  useEffect(() => {
    const onChange = () => setIsFullscreen(Boolean(document.fullscreenElement))
    document.addEventListener('fullscreenchange', onChange)
    return () => document.removeEventListener('fullscreenchange', onChange)
  }, [])

  const enter = () => {
    if (!targetRef.current) return
    targetRef.current.requestFullscreen?.()
  }

  const exit = () => document.exitFullscreen?.()

  return { isFullscreen, enter, exit }
}

const preloadCache = new Map<string, Promise<void>>()

export function preloadImage(url: string) {
  if (preloadCache.has(url)) return preloadCache.get(url)!
  const promise = new Promise<void>((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve()
    img.onerror = () => reject(new Error(`Failed to preload ${url}`))
    img.src = url
  })
  preloadCache.set(url, promise)
  return promise
}
