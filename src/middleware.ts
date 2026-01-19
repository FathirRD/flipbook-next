import { NextRequest, NextResponse } from 'next/server'

const ADMIN_TOKEN = process.env.ADMIN_TOKEN ?? 'dev-admin-token'

function isProtectedPath(pathname: string) {
  return pathname.startsWith('/admin') || pathname.startsWith('/api/publish') || pathname.startsWith('/api/admin')
}

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl
  if (!isProtectedPath(pathname)) return NextResponse.next()

  const authHeader = req.headers.get('authorization')
  const bearer = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : null
  const cookieToken = req.cookies.get('admin_token')?.value
  const token = bearer ?? cookieToken

  // Log the request for debugging
  console.log(`Middleware: ${pathname}, Token: ${token ? token : 'Missing'}`)

  if (token !== ADMIN_TOKEN) {
    return new NextResponse('Unauthorized', { status: 401, headers: { 'WWW-Authenticate': 'Bearer' } })
  }

  return NextResponse.next()
}

export const config = {
  matcher: ['/admin/:path*', '/api/publish', '/api/admin/:path*'],
}
