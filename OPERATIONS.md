# Operations Playbook (V1)

## Publish a book
1) Authenticate: set `admin_token={ADMIN_TOKEN}` cookie or send `Authorization: Bearer {ADMIN_TOKEN}`.
2) Go to `/admin/books`, create or open a book.
3) Publish tab → upload PDF → Publish. This will:
   - Render pages → WebP via `pdftoppm` + `cwebp`/`magick`.
   - Extract PDF link annotations into overlays (`source: pdf`).
   - Merge admin overlays (`source: admin`) from the overlays tab.
   - Write `manifest.json`, `overlays.json`, `thumb.webp`, page images under `/public/books/{slug}/{version}/`.
   - Update `/public/books/{slug}/latest.json`.
   - Mark version latest in DB.

## Overlay editing (V2.0 safe)
- Open `/admin/books/{id}?tab=overlays` (requires a manifest from a prior publish).
- Choose page, drag to draw hotspot → modal to set type (link/text/image), payload, upload image, enable/disable.
- Overlays stored in DB (`overlays_admin`) and merged at next publish.

## Rollback
- Point `latest.json` to a previous version manually, or republish from the older assets.
- Ensure cache purge for `/books/{slug}/latest.json` and, if needed, specific versioned assets (CDN).

## Embed
- Use iframe: `<iframe src="https://yourdomain/b/{slug}" style="width:100%;height:100vh;border:0;" allowfullscreen></iframe>`
- `?page=` and `?mode=reader` are supported; default mode is flip.

## Troubleshooting
- **Blank pages / missing images:** Verify `pdftoppm` and `cwebp` (or `magick`) are installed; check file permissions under `public/books`.
- **No overlays from PDF:** Ensure PDF has link annotations; run publish again.
- **Overlays misaligned:** Confirm page dimensions in `manifest.json` match rendered WebP; ensure CSS not overriding `object-fit: contain`.
- **DB down:** Viewer still works using `/books/{slug}/latest.json` and versioned assets; admin/publish will fail until DB recovers.
- **Auth errors:** Confirm `ADMIN_TOKEN`; clear cookies; send proper Bearer token.
- **Rate limiting (429):** Adjust `RATE_LIMIT_*` envs or slow requests.
