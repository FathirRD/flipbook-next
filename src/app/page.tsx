import Link from 'next/link'

export default function HomePage() {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <div className="panel">
        <div className="text-xs uppercase tracking-wide text-slate-400 mb-2">Flipbook Platform</div>
        <div className="text-2xl font-semibold mb-3">Static-first viewer + admin</div>
        <p className="text-slate-400 mb-4">
          Viewer runtime reads only immutable CDN assets (manifest, overlays, webp pages). Admin can upload a PDF, publish, and the server writes a versioned bundle
          under <code className="text-slate-200">/public/books/{"{slug}"}/{"{version}"}/</code>.
        </p>


        <div className="flex flex-wrap gap-3">
          <Link className="btn" href="/admin/books">
            Admin: Books
          </Link>
          <Link className="btn" href="/b/demo-magazine" target="_blank">
            Open Demo Viewer
          </Link>
        </div>
      </div>
      <div className="panel">
        <div className="font-semibold mb-2">Static delivery contract</div>
        <p className="text-slate-400 mb-3">
          Latest version is discovered via <code className="text-slate-200">/books/{"{slug}"}/latest.json</code>. Viewer only fetches static files, so it still works
          if the DB is offline as long as the CDN still has the bundle.
        </p>
        <code className="block whitespace-pre-wrap text-slate-100">
          {`/books/{slug}/{version}/manifest.json
/books/{slug}/{version}/overlays.json
/books/{slug}/{version}/thumb.webp
/books/{slug}/{version}/pages/page-0001.webp...page-N.webp`}
        </code>
      </div>
    </div>
  )
}
