#!/usr/bin/env node
/**
 * Extracts PDF link annotations and outline/TOC into JSON files.
 * Usage: node scripts/pdf_extract.mjs <pdfPath> <overlaysOut> <tocOut>
 */
import fs from 'fs/promises'
import path from 'path'
import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs'

async function main() {
  const [, , pdfPath, overlaysOut, tocOut] = process.argv
  if (!pdfPath || !overlaysOut || !tocOut) {
    console.error('Usage: node scripts/pdf_extract.mjs <pdfPath> <overlaysOut> <tocOut>')
    process.exit(1)
  }

  try {
    const buf = await fs.readFile(pdfPath)
    const data = new Uint8Array(buf.buffer, buf.byteOffset, buf.byteLength)
    const doc = await pdfjsLib.getDocument({ data, disableWorker: true }).promise
    const overlays = []

    const resolveDestPage = async (dest) => {
      try {
        const destArray = Array.isArray(dest) ? dest : await doc.getDestination(dest)
        const [ref] = destArray ?? []
        if (ref) {
          const idx = await doc.getPageIndex(ref)
          return idx + 1
        }
      } catch (err) {
        console.warn('Skipping link dest; failed to resolve', err?.message || err)
      }
      return null
    }

    for (let i = 1; i <= doc.numPages; i++) {
      const page = await doc.getPage(i)
      const viewport = page.getViewport({ scale: 1 })
      const annotations = await page.getAnnotations()
      for (let idx = 0; idx < annotations.length; idx++) {
        const ann = annotations[idx]
        if (ann?.subtype !== 'Link' || (!ann.url && !ann.dest)) continue
        const [x1, y1, x2, y2] = ann.rect
        const w = (x2 - x1) / viewport.width
        const h = (y2 - y1) / viewport.height
        const x = x1 / viewport.width
        const y = 1 - y2 / viewport.height
        let href = ann.url ?? null
        if (!href && ann.dest) {
          const pageNumber = await resolveDestPage(ann.dest)
          if (pageNumber) {
            href = `?page=${pageNumber}`
          }
        }
        if (!href) continue
        overlays.push({
          id: `link-${i}-${idx}`,
          page: i,
          type: 'link',
          x,
          y,
          w,
          h,
          href,
          source: 'pdf',
        })
      }
    }

    const outline = await doc.getOutline()
    const toc = []
    const walk = async (nodes) => {
      for (const node of nodes) {
        let pageNumber = null
        if (node.dest) {
          try {
            const destArray = Array.isArray(node.dest) ? node.dest : await doc.getDestination(node.dest)
            const [ref] = destArray ?? []
            if (ref) {
              const idx = await doc.getPageIndex(ref)
              pageNumber = idx + 1
            }
          } catch (err) {
            console.warn('Skipping outline item; failed to resolve destination', err?.message || err)
          }
        }
        if (pageNumber) {
          toc.push({
            id: node.title ?? `toc-${toc.length}`,
            label: node.title ?? `Page ${pageNumber}`,
            page: pageNumber,
          })
        }
        if (node.items?.length) await walk(node.items)
      }
    }
    if (outline) await walk(outline)

    await fs.mkdir(path.dirname(overlaysOut), { recursive: true })
    await fs.writeFile(overlaysOut, JSON.stringify(overlays, null, 2))
    await fs.writeFile(tocOut, JSON.stringify(toc, null, 2))
    process.exit(0)
  } catch (err) {
    console.error('pdf_extract failed (non-fatal):', err?.message || err)
    try {
      await fs.mkdir(path.dirname(overlaysOut), { recursive: true })
      await fs.writeFile(overlaysOut, '[]')
      await fs.writeFile(tocOut, '[]')
    } catch {}
    process.exit(0)
  }
}

main()
