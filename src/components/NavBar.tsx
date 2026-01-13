import Link from 'next/link'
import { cookies } from 'next/headers'

const links = [
  { href: '/', label: 'Home' },
  { href: '/admin/books', label: 'Admin' },
  { href: '/b/demo-magazine', label: 'Viewer demo', target: '_blank' },
]

export default function NavBar() {
  const token = cookies().get('admin_token')?.value ?? ''

  return (
    <header className="sticky top-0 z-20 border-b border-slate-800/80 bg-slate-900/70 backdrop-blur">
      <nav className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3 text-sm">
        <div className="font-semibold text-slate-100">Flipbook</div>
        <div className="flex items-center gap-2">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              target={link.target}
              className="rounded-lg px-3 py-2 text-slate-300 hover:text-white hover:bg-white/5"
            >
              {link.label}
            </Link>
          ))}
        </div>
        {token && <span className="ml-auto rounded-full border border-emerald-400/50 px-2 py-1 text-xs text-emerald-100">authed</span>}
      </nav>
    </header>
  )
}
