import fs from 'fs/promises'
import path from 'path'
import { NextRequest, NextResponse } from 'next/server'

export async function POST(req: NextRequest) {
  const form = await req.formData()
  const file = form.get('file')
  const bookId = String(form.get('bookId') ?? '')
  if (!(file instanceof File) || !bookId) {
    return NextResponse.json({ ok: false, error: 'Missing file or bookId' }, { status: 400 })
  }

  const buffer = Buffer.from(await file.arrayBuffer())
  const safeName = (file.name || 'upload').replace(/[^a-zA-Z0-9._-]+/g, '_')
  const dir = path.join(process.cwd(), 'public', 'media', 'books', bookId)
  await fs.mkdir(dir, { recursive: true })
  const filename = `${Date.now()}-${safeName}`
  const dest = path.join(dir, filename)
  await fs.writeFile(dest, buffer)

  const url = `/media/books/${bookId}/${filename}`
  return NextResponse.json({ ok: true, url })
}
