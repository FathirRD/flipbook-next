'use client'

import { useState } from 'react'

type Props = {
  bookId: string
  slug: string
  title: string
}

type PublishResponse = {
  ok: boolean
  manifest?: string
  overlays?: string
  version?: string
  error?: string
}

export default function PublishForm({ bookId, slug, title }: Props) {
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<string | null>(null)

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = event.currentTarget
    const file = (form.elements.namedItem('pdf') as HTMLInputElement | null)?.files?.[0]
    if (!file) {
      setMessage('Please choose a PDF')
      return
    }

    const formData = new FormData()
    formData.append('pdf', file)
    formData.append('bookId', bookId)
    formData.append('slug', slug)
    formData.append('title', title)

    setBusy(true)
    setMessage(null)

    try {
      const res = await fetch('/api/publish', {
        method: 'POST',
        body: formData,
        credentials: 'include',
      })
      const json = (await res.json()) as PublishResponse
      if (!json.ok) {
        setMessage(json.error ?? 'Publish failed')
      } else {
        setMessage(`Published ${json.version} (${json.manifest})`)
        form.reset()
      }
    } catch (err: any) {
      setMessage(err.message ?? 'Publish failed')
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className="space-y-3" onSubmit={handleSubmit} encType="multipart/form-data">
      <div className="text-sm text-slate-400">Upload a PDF to create a versioned static bundle (webp pages, manifest, overlays, latest.json).</div>
      <input type="file" name="pdf" accept="application/pdf" className="text-sm" />
      <button className="btn" type="submit" disabled={busy}>
        {busy ? 'Publishing...' : 'Publish'}
      </button>
      {message && <div className="text-sm text-emerald-200">{message}</div>}
    </form>
  )
}
