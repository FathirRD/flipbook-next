import fs from 'fs/promises'
import path from 'path'
import os from 'os'
import { exec as execCb, execFile as execFileCb } from 'child_process'
import { promisify } from 'util'
import { Book } from '@prisma/client'
import { prisma } from '../prisma'
import { OverlayElement } from '@/modules/overlays/types'
import { BookManifest, ManifestPage } from '@/modules/publish/types'
import { TocItem } from '@/modules/books/types'
import { defaultSettings } from '@/modules/books/data'

const exec = promisify(execCb)
const execFile = promisify(execFileCb)

async function ensureDir(dir: string) {
  await fs.mkdir(dir, { recursive: true })
}

async function convertToWebp(input: string, output: string, resize?: number) {
  const resizeArgs = resize ? ` -resize ${resize} 0` : ''
  try {
    await exec(`cwebp -quiet -q 80${resizeArgs} "${input}" -o "${output}"`)
    return
  } catch (err) {
    // fall through
  }

  try {
    const resizeArg = resize ? `-resize ${resize}` : ''
    await exec(`magick convert "${input}" ${resizeArg} -quality 85 "${output}"`)
  } catch (err) {
    throw new Error('cwebp or ImageMagick (magick) is required to convert images to webp')
  }
}

async function renderPages(pdfPath: string, destDir: string, slug: string, version: string) {
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'flipbook-'))
  try {
    try {
      const pdftoppmBin = process.env.PDFTOPPM_PATH || 'pdftoppm'
      await execFile(pdftoppmBin, ['-png', '-r', '150', pdfPath, path.join(tmpDir, 'page')])
    } catch {
      throw new Error('pdftoppm is required to rasterize PDFs; install poppler-utils/ImageMagick with ghostscript.')
    }

    const files = (await fs.readdir(tmpDir)).filter((f) => f.endsWith('.png')).sort()
    if (files.length === 0) throw new Error('No pages rendered from PDF')

    const pages: ManifestPage[] = []
    const pagesDir = path.join(destDir, 'pages')
    await ensureDir(pagesDir)

    for (let i = 0; i < files.length; i++) {
      const index = i + 1
      const padded = String(index).padStart(4, '0')
      const input = path.join(tmpDir, files[i])
      const output = path.join(pagesDir, `page-${padded}.webp`)
      await convertToWebp(input, output)

      pages.push({
        index,
        src: `/books/${slug}/${version}/pages/page-${padded}.webp`,
        thumb: `/books/${slug}/${version}/pages/page-${padded}.webp`,
        width: 0,
        height: 0,
      })
    }

    const thumbInput = path.join(pagesDir, 'page-0001.webp')
    const thumbOutput = path.join(destDir, 'thumb.webp')
    try {
      await convertToWebp(thumbInput, thumbOutput, 320)
    } catch {
      await fs.copyFile(thumbInput, thumbOutput)
    }

    return { pages, thumb: `/books/${slug}/${version}/thumb.webp` }
  } finally {
    await fs.rm(tmpDir, { recursive: true, force: true })
  }
}

async function getAdminOverlays(bookId: string) {
  const records = await prisma.overlayAdmin.findMany({ where: { bookId, enabled: true } })
  return records.map((ov) => {
    const payload = ov.payload ? JSON.parse(ov.payload) : {}
    return {
      id: ov.id,
      page: ov.page,
      type: ov.type as OverlayElement['type'],
      x: ov.x,
      y: ov.y,
      w: ov.w,
      h: ov.h,
      href: payload.href,
      title: payload.title,
      body: payload.body,
      text: payload.body,
      imageSrc: payload.imageSrc,
      payload,
      source: 'admin' as const,
    } satisfies OverlayElement
  })
}

export async function publishPdfToStatic(book: Book, file: File) {
  const version = `v${Date.now().toString(36)}`
  const baseDir = path.join(process.cwd(), 'public', 'books', book.slug)
  const versionDir = path.join(baseDir, version)
  await ensureDir(versionDir)

  const tmpPdf = path.join(await fs.mkdtemp(path.join(os.tmpdir(), 'flipbook-upload-')), 'upload.pdf')
  const pdfBuffer = Buffer.from(await file.arrayBuffer())
  await fs.writeFile(tmpPdf, pdfBuffer)

  const overlaysPath = path.join(versionDir, 'overlays.json')
  const tocPath = path.join(versionDir, 'toc.json')
  const extractorPath = path.join(process.cwd(), 'scripts', 'pdf_extract.mjs')
  try {
    await exec(`node "${extractorPath}" "${tmpPdf}" "${overlaysPath}" "${tocPath}"`, { timeout: 120_000 })
  } catch (err) {
    console.warn('pdf_extract script failed (non-fatal)', err)
    await fs.writeFile(overlaysPath, '[]')
    await fs.writeFile(tocPath, '[]')
  }
  const pdfOverlays: OverlayElement[] = await fs
    .readFile(overlaysPath, 'utf-8')
    .then((txt) => JSON.parse(txt))
    .catch(() => [])
  const toc: TocItem[] = await fs
    .readFile(tocPath, 'utf-8')
    .then((txt) => JSON.parse(txt))
    .catch(() => [])
  const adminOverlays = await getAdminOverlays(book.id)
  const renderResult = await renderPages(tmpPdf, versionDir, book.slug, version)

  const manifest: BookManifest = {
    slug: book.slug,
    title: book.title,
    version,
    pageCount: renderResult.pages.length,
    pageWidth: renderResult.pages[0]?.width || 1200,
    pageHeight: renderResult.pages[0]?.height || 1600,
    createdAt: new Date().toISOString(),
    thumb: renderResult.thumb,
    pages: renderResult.pages.map((p) => ({ ...p, width: renderResult.pages[0]?.width || 1200, height: renderResult.pages[0]?.height || 1600 })),
    toc,
  }

  const manifestPath = path.join(versionDir, 'manifest.json')
  await fs.writeFile(manifestPath, JSON.stringify(manifest, null, 2))
  const overlayCombined: OverlayElement[] = [...pdfOverlays, ...adminOverlays]
  await fs.writeFile(overlaysPath, JSON.stringify(overlayCombined, null, 2))

  const latestDescriptor = {
    slug: book.slug,
    title: book.title,
    version,
    manifest: `/books/${book.slug}/${version}/manifest.json`,
    overlays: `/books/${book.slug}/${version}/overlays.json`,
    thumb: renderResult.thumb,
    pageCount: manifest.pageCount,
  }
  await fs.writeFile(path.join(baseDir, 'latest.json'), JSON.stringify(latestDescriptor, null, 2))

  await prisma.$transaction(async (tx) => {
    await tx.bookVersion.updateMany({ where: { bookId: book.id, isLatest: true }, data: { isLatest: false } })
    await tx.bookVersion.create({
      data: {
        bookId: book.id,
        version,
        manifestUrl: latestDescriptor.manifest,
        overlaysUrl: latestDescriptor.overlays,
        thumbUrl: latestDescriptor.thumb,
        assetsBaseUrl: `/books/${book.slug}/${version}`,
        pageCount: manifest.pageCount,
        pageWidth: manifest.pageWidth,
        pageHeight: manifest.pageHeight,
        isLatest: true,
      },
    })
    const settingsValue =
      typeof book.settings === 'string' ? book.settings : JSON.stringify(defaultSettings)
    await tx.book.update({
      where: { id: book.id },
      data: {
        status: 'published',
        settings: settingsValue,
      },
    })
  })

  return {
    ok: true,
    manifest: latestDescriptor.manifest,
    overlays: latestDescriptor.overlays,
    version,
  }
}
