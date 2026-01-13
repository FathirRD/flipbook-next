import type { Metadata } from 'next'
import { Space_Grotesk } from 'next/font/google'
import './globals.css'
import NavBar from '@/components/NavBar'

const font = Space_Grotesk({ subsets: ['latin'], variable: '--font-sg' })

export const metadata: Metadata = {
  title: 'Flipbook Platform',
  description: 'Static-first flipbook viewer and admin',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={`${font.variable} bg-slate-950 text-slate-100`}>
        <div className="min-h-screen">
          <NavBar />
          <main className="mx-auto max-w-6xl px-4 py-6">{children}</main>
        </div>
      </body>
    </html>
  )
}
