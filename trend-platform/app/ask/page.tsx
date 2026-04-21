'use client'

import Sidebar from '@/components/Sidebar'
import ChatInterface from '@/components/ChatInterface'

export default function AskPage() {
  return (
    <div className="flex min-h-screen bg-slate-950 text-slate-50">
      <Sidebar />

      <main className="flex-1 overflow-y-auto">
        <header className="sticky top-0 z-10 border-b border-slate-900 bg-slate-950/80 backdrop-blur px-8 py-6">
          <h2 className="text-3xl font-semibold tracking-tight text-white">Ask</h2>
          <p className="text-slate-400 mt-1 text-sm">
            Vector retrieval (384-d MiniLM) → top matches → subset-only reasoning → polished answer.
          </p>
        </header>

        <div className="p-8 max-w-4xl mx-auto">
          <ChatInterface />
        </div>
      </main>
    </div>
  )
}
