import { useEffect, useRef, useState } from 'react'
import { PageFlip } from 'page-flip'
import { renderPDF } from '../lib/pdf'

export default function FlipBook() {
  const bookRef = useRef<HTMLDivElement>(null)
  const [images, setImages] = useState<string[]>([])

  useEffect(() => {
    renderPDF('/sample.pdf').then(setImages)
  }, [])

  useEffect(() => {
    if (!bookRef.current || images.length === 0) return

    const pageFlip = new PageFlip(bookRef.current, {
      width: 550,
      height: 733,
      size: 'stretch',
      showCover: true,
    })

    const pages = images.map((src, i) => {
      const div = document.createElement('div')
      div.className = 'page'
      div.innerHTML = `<img src="${src}" style="width:100%;height:100%" />`
      return div
    })

    pageFlip.loadFromHTML(pages)
  }, [images])

  return <div ref={bookRef}></div>
}