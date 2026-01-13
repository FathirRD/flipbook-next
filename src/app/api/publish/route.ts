import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { rateLimit } from '@/lib/rate-limit'
import { publishPdfToStatic } from '@/lib/publish/pipeline'

export const runtime = 'nodejs'

export async function POST(req: NextRequest) {
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0] ?? 'unknown'
  const limit = rateLimit(`publish:${ip}`)
  if (!limit.ok) {
    return NextResponse.json({ ok: false, error: 'Rate limited' }, { status: 429 })
  }

  const form = await req.formData()
  const pdf = form.get('pdf')
  if (!(pdf instanceof File)) {
    return NextResponse.json({ ok: false, error: 'Missing pdf file' }, { status: 400 })
  }
  const bookId = String(form.get('bookId') ?? '')
  if (!bookId) return NextResponse.json({ ok: false, error: 'Missing book id' }, { status: 400 })

  const book = await prisma.book.findUnique({ where: { id: bookId } })
  if (!book) return NextResponse.json({ ok: false, error: 'Book not found' }, { status: 404 })

  try {
    const result = await publishPdfToStatic(book, pdf)
    return NextResponse.json(result)
  } catch (err: any) {
    console.error(err)
    return NextResponse.json({ ok: false, error: err?.message ?? 'Publish failed' }, { status: 500 })
  }
}
