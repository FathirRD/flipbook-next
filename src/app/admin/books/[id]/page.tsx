import fs from 'fs/promises'
import path from 'path'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import PublishForm from '@/components/PublishForm'
import OverlayEditor from '@/components/admin/OverlayEditor'
import { prisma } from '@/lib/prisma'
import { defaultSettings } from '@/modules/books/data'
import { BookSettings } from '@/modules/books/types'
import { BookManifest } from '@/modules/publish/types'

export const dynamic = 'force-dynamic'

function mergeSettings(settings: any): BookSettings {
  const parsed = typeof settings === 'string' ? JSON.parse(settings) : settings
  const base = defaultSettings
  return {
    general: { ...base.general, ...(parsed?.general ?? {}) },
    layout: { ...base.layout, ...(parsed?.layout ?? {}) },
    controls: { ...base.controls, ...(parsed?.controls ?? {}) },
    toc: parsed?.toc ?? base.toc,
  }
}

async function getBook(id: string) {
  const book = await prisma.book.findUnique({
    where: { id },
    include: { versions: { orderBy: { createdAt: 'desc' } } },
  })
  return book
}

async function saveBook(formData: FormData) {
  'use server'
  const id = String(formData.get('id') ?? '')
  const title = String(formData.get('title') ?? '').trim()
  const slug = String(formData.get('slug') ?? '').trim()
  const defaultMode = (formData.get('defaultMode') as string) || 'flip'
  const allowDownload = formData.get('allowDownload') === 'on'
  const fitMode = (formData.get('fitMode') as string) || 'page'

  const book = await prisma.book.findUnique({ where: { id } })
  if (!book) throw new Error('Book not found')

  const settings = mergeSettings(book.settings)
  settings.controls.allowDownload = allowDownload
  settings.controls.fitMode = fitMode as any

  await prisma.book.update({
    where: { id },
    data: {
      title,
      slug,
      defaultMode,
      settings: JSON.stringify(settings),
    },
  })

  revalidatePath(`/admin/books/${id}`)
}

async function fetchManifest(slug?: string | null, version?: string | null) {
  if (!slug || !version) return null
  try {
    const manifestPath = path.join(process.cwd(), 'public', 'books', slug, version, 'manifest.json')
    const raw = await fs.readFile(manifestPath, 'utf-8')
    return JSON.parse(raw) as BookManifest
  } catch (err) {
    console.warn('Failed to load manifest from disk', err)
    return null
  }
}

export default async function AdminBookDetailPage({
  params,
  searchParams,
}: {
  params: { id: string }
  searchParams?: Record<string, string | string[] | undefined>
}) {
  const book = await getBook(params.id)
  if (!book) return notFound()

  const latest = book.versions.find((v) => v.isLatest) ?? book.versions[0]
  const manifest = latest ? await fetchManifest(book.slug, latest.version) : null
  const settings = mergeSettings(book.settings)
  const publicUrl = `${process.env.NEXT_PUBLIC_SITE_URL ?? ''}/b/${book.slug}`
  const embedSnippet = `<iframe src="${publicUrl}?mode=flip" style="width:100%;height:100vh;border:0;" allowfullscreen></iframe>`
  const tab = (typeof searchParams?.tab === 'string' ? searchParams?.tab : 'details') ?? 'details'

  const tabs = [
    { id: 'details', label: 'Details' },
    { id: 'overlays', label: 'Overlays' },
    { id: 'publish', label: 'Publish' },
  ]

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <div className="text-xs uppercase tracking-wide text-slate-400">Admin / Books</div>
          <div className="text-xl font-semibold">{book.title}</div>
          <div className="text-slate-400 text-sm">/{book.slug}</div>
        </div>
        <Link className="btn" href="/admin/books">
          Back
        </Link>
      </div>

      <div className="flex gap-2 border-b border-slate-800 pb-2">
        {tabs.map((t) => (
          <Link
            key={t.id}
            href={`/admin/books/${book.id}?tab=${t.id}`}
            className={`rounded-lg px-3 py-2 text-sm ${tab === t.id ? 'bg-white/5 border border-slate-700' : 'text-slate-400'}`}
          >
            {t.label}
          </Link>
        ))}
      </div>

      {tab === 'details' && (
        <form className="panel space-y-3" action={saveBook}>
          <input type="hidden" name="id" value={book.id} />
          <div className="flex flex-wrap gap-4">
            <label className="flex-1 min-w-[220px] space-y-1">
              <div className="text-sm text-slate-400">Title</div>
              <input name="title" defaultValue={book.title} className="input w-full" />
            </label>
            <label className="flex-1 min-w-[220px] space-y-1">
              <div className="text-sm text-slate-400">Slug</div>
              <input name="slug" defaultValue={book.slug} className="input w-full" />
            </label>
          </div>
          <div className="grid gap-3 md:grid-cols-3">
            <label className="space-y-1">
              <div className="text-sm text-slate-400">Allow download</div>
              <input type="checkbox" name="allowDownload" defaultChecked={settings.controls.allowDownload} />
            </label>
            <label className="space-y-1">
              <div className="text-sm text-slate-400">Default viewer mode</div>
              <select name="defaultMode" defaultValue={book.defaultMode ?? 'flip'} className="input w-full">
                <option value="flip">Flip (default)</option>
                <option value="reader">Reader</option>
              </select>
            </label>
            <label className="space-y-1">
              <div className="text-sm text-slate-400">Fit mode default</div>
              <select name="fitMode" defaultValue={settings.controls.fitMode} className="input w-full">
                <option value="page">Fit page</option>
                <option value="width">Fit width</option>
                <option value="height">Fit height</option>
              </select>
            </label>
          </div>
          <button className="btn" type="submit">
            Save
          </button>
        </form>
      )}

      {tab === 'overlays' && (
        <div className="space-y-3">
          <div className="panel">
            <div className="text-sm text-slate-400 mb-2">Overlay editor</div>
            {manifest && latest ? (
              <OverlayEditor bookId={book.id} slug={book.slug} version={latest.version} pages={manifest.pages} />
            ) : (
              <div className="text-sm text-slate-400">Publish once to create a manifest before adding overlays.</div>
            )}
          </div>
        </div>
      )}

      {tab === 'publish' && (
        <div className="grid gap-4 md:grid-cols-2">
          <div className="panel space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-sm text-slate-400">Latest published</div>
                {latest ? (
                  <div className="font-semibold">
                    {latest.version} - {latest.pageCount} pages
                  </div>
                ) : (
                  <div className="text-slate-400">Not published yet</div>
                )}
              </div>
            </div>
            {latest && (
              <div className="space-y-2 text-sm text-slate-300">
                <div>Manifest: {latest.manifestUrl}</div>
                <div>Overlays: {latest.overlaysUrl}</div>
                <div>Thumb: {latest.thumbUrl}</div>
              </div>
            )}
            <PublishForm bookId={book.id} slug={book.slug} title={book.title} />
          </div>

          <div className="panel space-y-2">
            <div className="text-sm text-slate-400">Embed</div>
            <div className="pill">{publicUrl}</div>
            <textarea readOnly className="input w-full text-sm" rows={3} value={embedSnippet} />
            <div className="text-xs text-slate-400">
              Auth: add a cookie <code className="text-slate-200">admin_token</code> with your <code className="text-slate-200">ADMIN_TOKEN</code> to access admin +
              publish endpoints.
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
