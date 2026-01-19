# Flipbook static-first (Next.js)

Next.js App Router + Tailwind + Prisma (SQLite) with a static-first viewer. Admin uploads a PDF; the server renders WebP pages, extracts link annotations into overlays, writes a versioned bundle under `public/books/{slug}/{version}`, and updates `latest.json` for the viewer.

## Running

- `npm install`
- External deps: `pdftoppm` (poppler) and `cwebp` (or ImageMagick `magick` CLI) available on the server for publish.
- `npx prisma generate` and `npx prisma db push` (creates `prisma/dev.db`; may need Node 20 if schema engine errors on Win/Node 22)
- `npm run dev`

## Repository layout

- `public/books/{slug}/latest.json` → `{version, manifest, overlays, thumb, pageCount}`
- `public/books/{slug}/{version}/manifest.json` → page metadata (webp URLs, dimensions, toc)
- `public/books/{slug}/{version}/overlays.json` → normalized overlay boxes (`0..1` coords)
- `src/app/b/[slug]/page.tsx` + `src/components/viewer/Viewer.tsx` → static-only runtime (default flip mode + reader fallback; fit/width/height, zoom, thumbnails, fullscreen, lazy load, deep-link `?page=` / `?mode=`)
- `src/app/admin/books/*` → admin list/create/edit + publish form (uploads PDF to `/api/publish`)
- `src/app/api/publish/route.ts` + `src/lib/publish/pipeline.ts` → pdftoppm → png → cwebp; pdfjs-dist for link overlays + TOC extraction; merges admin overlays; writes manifest/overlays/latest.json and updates Prisma
- `prisma/schema.prisma` → users, books, book_versions, overlays, toc, audit_logs
- Overlays: `/admin/books/[id]?tab=overlays` lets you draw hotspots on pages (uses latest manifest), stores them in `overlayAdmin`, merges with PDF link annotations on publish into `overlays.json`.

## Publish contract / caching

- Publish writes:
  - `/books/{slug}/{version}/manifest.json`
  - `/books/{slug}/{version}/overlays.json`
  - `/books/{slug}/{version}/thumb.webp`
  - `/books/{slug}/{version}/pages/page-0001.webp ... page-N.webp`
  - `/books/{slug}/latest.json`
- Serve these with `Cache-Control: public, max-age=31536000, immutable` (versioned) and `Cache-Control: public, max-age=60` for `latest.json`.
- Apache example: `Header set Cache-Control "public, max-age=31536000, immutable"` inside `/books/*/v*`; `Header set Cache-Control "public, max-age=60"` for `latest.json`.
- Cloudflare example: Cache Everything page rule on `/books/*/v*`, Edge Cache TTL 1y; shorter TTL (e.g., 60s) on `/books/*/latest.json`.
- Viewer is DB-free at runtime; it only fetches static assets and still works if the DB is down.

## Auth / rate limiting

- Admin and `/api/publish` are protected by middleware expecting `Authorization: Bearer ${ADMIN_TOKEN}` or an `admin_token` cookie (see `.env` / `.env.example`).
- Simple in-memory IP rate limit is applied inside `/api/publish`.

## Demo bundle

A sample bundle lives at `public/books/demo-magazine/v1` with `public/books/demo-magazine/latest.json`. Open `/b/demo-magazine` to verify the viewer. A demo PDF for QA is available at `public/books/demo.pdf`.
