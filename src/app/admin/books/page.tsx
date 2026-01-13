import Link from 'next/link'
import { prisma } from '@/lib/prisma'

async function getBooks() {
  return prisma.book.findMany({
    orderBy: { createdAt: 'desc' },
    include: {
      versions: {
        where: { isLatest: true },
        orderBy: { createdAt: 'desc' },
        take: 1,
      },
    },
  })
}

export default async function AdminBooksPage() {
  const books = await getBooks()

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <div className="text-xs uppercase tracking-wide text-slate-400">Admin</div>
          <div className="text-xl font-semibold">Books</div>
        </div>
        <Link className="btn" href="/admin/books/new">
          + Add book
        </Link>
      </div>

      <div className="panel overflow-hidden">
        <table className="w-full border-collapse">
          <thead className="text-left text-slate-400 text-sm border-b border-slate-800">
            <tr>
              <th className="py-2 px-2">Title</th>
              <th className="py-2 px-2">Status</th>
              <th className="py-2 px-2">Latest</th>
              <th className="py-2 px-2">Updated</th>
              <th className="py-2 px-2">Actions</th>
            </tr>
          </thead>
          <tbody>
            {books.map((book) => {
              const latest = book.versions[0]
              return (
                <tr key={book.id} className="border-b border-slate-800/80">
                  <td className="py-3 px-2">
                    <div className="font-semibold">{book.title}</div>
                    <div className="text-sm text-slate-400">/{book.slug}</div>
                  </td>
                  <td className="py-3 px-2">
                    <span className={`pill ${book.status === 'published' ? 'pill-success' : 'pill-warning'}`}>{book.status}</span>
                  </td>
                  <td className="py-3 px-2">{latest?.version ?? '—'}</td>
                  <td className="py-3 px-2 text-slate-400">{new Date(book.updatedAt).toLocaleString()}</td>
                  <td className="py-3 px-2">
                    <div className="flex flex-wrap gap-2">
                      <Link className="btn" href={`/admin/books/${book.id}`}>
                        Edit
                      </Link>
                      <Link className="btn" href={`/b/${book.slug}`} target="_blank">
                        View
                      </Link>
                    </div>
                  </td>
                </tr>
              )
            })}
            {books.length === 0 && (
              <tr>
                <td className="py-6 px-2 text-slate-400" colSpan={5}>
                  No books yet. Create one to upload a PDF and publish a static bundle.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
export const dynamic = 'force-dynamic'
