# Deployment Guide (V1)

Static-first viewer with server-side publish pipeline (Next.js App Router + Prisma/SQLite).

## Prerequisites
- Node 18+ (Node 20 recommended)
- `pdftoppm` (poppler-utils) and `cwebp` (or ImageMagick `magick`) on the server PATH
- `libwebp-tools` package if using Debian/Ubuntu
- Prisma database migrated: `npx prisma db push`

## Build & Run
1. Install deps: `npm install`
2. Build: `npm run build`
3. Run: `npm start` (or deploy via PM2/systemd/Vercel; ensure publish scripts run on a host with poppler+webp)

## Static assets
- Published bundles live under `/public/books/{slug}/{version}/...`
- Latest pointer: `/public/books/{slug}/latest.json`
- Media uploads: `/public/media/books/{bookId}/...`

## Cache headers (Apache example)
- Versioned assets: `Cache-Control: public, max-age=31536000, immutable`
- `latest.json`: `Cache-Control: public, max-age=60`

## Cloudflare cache rules
- Cache everything on `/books/*/v*` with Edge TTL 1 year.
- Short TTL (e.g., 60s) on `/books/*/latest.json`.
- Bypass cache for `/api/*`.

## Environment
- `.env` (example in `.env.example`)
  - `DATABASE_URL="file:./prisma/dev.db"`
  - `ADMIN_TOKEN` for admin/publish auth (Bearer or `admin_token` cookie)
  - Rate limit knobs: `RATE_LIMIT_WINDOW_MS`, `RATE_LIMIT_MAX`

## File permissions
- Ensure the server process can write to `public/books` and `public/media` for publish and uploads.

## Server checklist
1) Install poppler-utils (`pdftoppm`) and webp tools (`cwebp`) or ImageMagick (`magick` supports webp).
2) Ensure `public/books` and `public/media` are writable by the runtime user.
3) Apache/Nginx: serve `/public` statically; set cache headers above for `/books/**`; do not proxy `/books` through Next.js.
4) Cloudflare (if used): cache rules above; bypass cache for `/api/*`.
5) Environment: set `ADMIN_TOKEN`, `DATABASE_URL`; run `npx prisma db push` before first start.
