import fs from 'fs/promises'
import path from 'path'
import { NextRequest, NextResponse } from 'next/server'
import { OverlayElement } from '@/modules/overlays/types'

type Payload = {
  slug: string
  version: string
  overlays: OverlayElement[]
}

export async function POST(req: NextRequest) {
  const body = (await req.json()) as Payload
  if (!body.slug || !body.version || !Array.isArray(body.overlays)) {
    return NextResponse.json({ ok: false, error: 'Missing slug/version/overlays' }, { status: 400 })
  }

  const dir = path.join(process.cwd(), 'public', 'books', body.slug, body.version)
  await fs.mkdir(dir, { recursive: true })
  const dest = path.join(dir, 'overlays.custom.json')
  const withSource = body.overlays.map((ov) => ({ ...ov, source: ov.source ?? 'custom' }))
  await fs.writeFile(dest, JSON.stringify(withSource, null, 2))
  return NextResponse.json({ ok: true })
}
