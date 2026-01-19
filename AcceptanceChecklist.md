Acceptance Checklist (V1)
1) Flip mode default loads and pages turn; reader mode works via ?mode=reader.
2) Toolbar controls: fit page/width/height, zoom in/out, prev/next, page jump, thumbnails toggle, fullscreen toggle.
3) Deep links: ?page= opens correct page; ?mode=reader/flip respected.
4) PDF link annotations appear as clickable overlays; open modal/link in viewer.
5) Admin overlay editor: draw hotspot, create link/text/image overlay, enable/disable, delete.
6) Publish merges PDF overlays + admin overlays into overlays.json; manifest/toc generated.
7) /books/{slug}/latest.json points to latest version; viewer works if DB is offline.
8) Iframe embed snippet works and supports ?page= in URL.
9) Cache headers plan: versioned assets immutable 1y; latest.json short TTL; CDN/Apache rules documented.
10) Demo QA assets present (public/books/demo.pdf + sample bundle) and load via /b/demo-magazine.
