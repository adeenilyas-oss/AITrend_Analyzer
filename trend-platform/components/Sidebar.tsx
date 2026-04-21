'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import UserMenu from '@/components/UserMenu'

export default function Sidebar() {
  const pathname = usePathname()

  const isActive = (path: string) => pathname === path

  const linkClass = (path: string) =>
    `block px-4 py-3 rounded-xl text-sm transition-colors ${
      isActive(path)
        ? 'bg-blue-600 text-white shadow-lg shadow-blue-900/20'
        : 'text-slate-300 hover:bg-slate-900 border border-transparent hover:border-slate-800'
    }`

  return (
    <aside className="w-64 shrink-0 border-r border-slate-900 bg-slate-950 min-h-screen flex flex-col">
      <div className="p-6 border-b border-slate-900">
        <div className="text-xs font-semibold tracking-[0.22em] uppercase text-slate-500">Pulse</div>
        <h1 className="mt-2 text-xl font-semibold text-white">AI Trend Intel</h1>
        <p className="text-xs text-slate-500 mt-1">Multi-platform ingestion + RAG</p>
      </div>

      <nav className="p-4 space-y-2 flex-1">
        <Link href="/dashboard" className={linkClass('/dashboard')}>
          Dashboard
        </Link>
        <Link href="/ask" className={linkClass('/ask')}>
          Ask
        </Link>
        <Link href="/sources" className={linkClass('/sources')}>
          Sources
        </Link>
      </nav>

      <div className="p-4 border-t border-slate-900 space-y-3">
        <UserMenu />
        <p className="text-[11px] text-slate-600 leading-relaxed">
          Retrieval uses pgvector on <span className="text-slate-500">posted_at</span> windows. Subset reasoning runs
          only on the top matches.
        </p>
      </div>
    </aside>
  )
}
