import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import { defaultSettings } from '@/modules/books/data'

async function createBook(formData: FormData) {
  'use server'
  const title = String(formData.get('title') ?? '').trim()
  const slugInput = String(formData.get('slug') ?? '').trim()
  const slug =
    slugInput ||
    title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
  if (!title || !slug) throw new Error('Title and slug are required')

  const book = await prisma.book.create({
    data: {
      title,
      slug,
      status: 'draft',
      settings: JSON.stringify(defaultSettings),
    },
  })

  revalidatePath('/admin/books')
  redirect(`/admin/books/${book.id}`)
}

export default function AdminBookNewPage() {
  return (
    <div className="panel max-w-2xl">
      <div className="text-xs uppercase tracking-wide text-slate-400 mb-1">Admin / Books</div>
      <div className="text-xl font-semibold mb-4">Create a book</div>
      <form className="space-y-4" action={createBook}>
        <label className="block space-y-1">
          <div className="text-slate-400 text-sm">Title</div>
          <input name="title" className="input w-full rounded-xl border border-slate-800 bg-slate-900/70 px-3 py-2" required />
        </label>
        <label className="block space-y-1">
          <div className="text-slate-400 text-sm">Slug</div>
          <input name="slug" className="input w-full rounded-xl border border-slate-800 bg-slate-900/70 px-3 py-2" placeholder="auto from title" />
        </label>
        <button className="btn" type="submit">
          Save
        </button>
      </form>
    </div>
  )
}
export const dynamic = 'force-dynamic'
