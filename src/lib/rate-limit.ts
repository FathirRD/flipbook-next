type Entry = {
  count: number
  expiresAt: number
}

const bucket = new Map<string, Entry>()

const windowMs = Number(process.env.RATE_LIMIT_WINDOW_MS ?? 60_000)
const maxRequests = Number(process.env.RATE_LIMIT_MAX ?? 30)

export function rateLimit(key: string) {
  const now = Date.now()
  const entry = bucket.get(key)
  if (!entry || entry.expiresAt < now) {
    bucket.set(key, { count: 1, expiresAt: now + windowMs })
    return { ok: true, remaining: maxRequests - 1 }
  }

  if (entry.count >= maxRequests) {
    return { ok: false, remaining: 0, resetIn: entry.expiresAt - now }
  }

  entry.count += 1
  return { ok: true, remaining: maxRequests - entry.count }
}
