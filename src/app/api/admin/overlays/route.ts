import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function POST(req: NextRequest) {
  const body = await req.json()
  const { bookId, page, x, y, w, h, type, payload, enabled = true } = body
  if (!bookId || !page || !type) return NextResponse.json({ ok: false, error: 'Missing fields' }, { status: 400 })

  const overlay = await prisma.overlayAdmin.create({
    data: {
      bookId,
      page: Number(page),
      x: Number(x),
      y: Number(y),
      w: Number(w),
      h: Number(h),
      type,
      payload: payload ? JSON.stringify(payload) : null,
      enabled: Boolean(enabled),
    },
  })
  return NextResponse.json({ ok: true, overlay })
}

export async function PUT(req: NextRequest) {
  const body = await req.json()
  const { id, enabled, payload } = body
  if (!id) return NextResponse.json({ ok: false, error: 'Missing id' }, { status: 400 })
  const overlay = await prisma.overlayAdmin.update({
    where: { id },
    data: {
      enabled: enabled === undefined ? undefined : Boolean(enabled),
      payload: payload ? JSON.stringify(payload) : undefined,
    },
  })
  return NextResponse.json({ ok: true, overlay })
}

export async function DELETE(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const id = searchParams.get('id')
  if (!id) return NextResponse.json({ ok: false, error: 'Missing id' }, { status: 400 })
  await prisma.overlayAdmin.delete({ where: { id } })
  return NextResponse.json({ ok: true })
}
