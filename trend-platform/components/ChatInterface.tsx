'use client'

import { useState } from 'react'
import { askQuestion } from '@/lib/api'
import MarkdownRenderer from './MarkdownRenderer'

type Source = {
  id: string
  platform: string
  source: string
  content: string
  url: string | null
  similarity: number
  postedAt: string
}

type Reasoning = {
  key_claims: string[]
  gaps_or_uncertainty: string
  passage_indices_used: number[]
  structured_answer: string
}

export default function ChatInterface() {
  const [query, setQuery] = useState('')
  const [answer, setAnswer] = useState<string | null>(null)
  const [reasoning, setReasoning] = useState<Reasoning | null>(null)
  const [sources, setSources] = useState<Source[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [daysBack, setDaysBack] = useState(7)

  async function handleAsk(e: React.FormEvent) {
    e.preventDefault()

    if (!query.trim()) {
      setError('Please enter a question')
      return
    }

    try {
      setLoading(true)
      setError(null)
      setAnswer(null)
      setReasoning(null)
      setSources([])

      const result = await askQuestion(query, daysBack, 20)
      setAnswer(result.answer)
      setReasoning(result.reasoning)
      setSources(result.sources || [])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to get answer')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-8">
      <form onSubmit={handleAsk} className="space-y-4">
        <div>
          <label htmlFor="query" className="block text-sm font-medium text-slate-300 mb-2">
            Ask a question about AI trends
          </label>
          <textarea
            id="query"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="e.g., What are people saying about agentic workflows this week?"
            className="w-full px-4 py-3 bg-slate-900/60 border border-slate-800 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-blue-500/70 focus:ring-2 focus:ring-blue-500/20 transition-shadow"
            rows={3}
          />
        </div>

        <div className="flex flex-col sm:flex-row sm:items-end gap-4">
          <div className="flex-1">
            <label htmlFor="days" className="block text-sm font-medium text-slate-300 mb-2">
              Time range (uses posted_at)
            </label>
            <select
              id="days"
              value={daysBack}
              onChange={(e) => setDaysBack(Number(e.target.value))}
              className="w-full px-4 py-2.5 bg-slate-900/60 border border-slate-800 rounded-xl text-white focus:outline-none focus:border-blue-500/70"
            >
              <option value={1}>Last 24 hours</option>
              <option value={7}>Last 7 days</option>
              <option value={30}>Last 30 days</option>
            </select>
          </div>
          <button
            type="submit"
            disabled={loading}
            className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:bg-slate-800 disabled:text-slate-500 text-white font-medium transition-colors shadow-lg shadow-blue-900/20"
          >
            {loading ? 'Retrieving...' : 'Run analysis'}
          </button>
        </div>
      </form>

      {error && (
        <div className="p-4 bg-red-950/60 border border-red-900/70 text-red-100 rounded-xl text-sm">
          {error}
        </div>
      )}

      {/* {reasoning && (
        <div className="rounded-xl border border-slate-800 bg-slate-900/40 p-6 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-sm font-semibold text-slate-200">Reasoning trace (top retrieved posts only)</h3>
            <span className="text-[11px] uppercase tracking-wide text-slate-500">Subset-only</span>
          </div>
          {reasoning.key_claims?.length > 0 && (
            <ul className="list-disc list-inside text-sm text-slate-300 space-y-1">
              {reasoning.key_claims.map((c, i) => (
                <li key={i}>{c}</li>
              ))}
            </ul>
          )}
          {reasoning.gaps_or_uncertainty && (
            <p className="text-xs text-slate-500">
              <span className="text-slate-400 font-medium">Gaps: </span>
              {reasoning.gaps_or_uncertainty}
            </p>
          )}
          {reasoning.structured_answer && (
            <div className="text-sm border-t border-slate-800 pt-4">
              <MarkdownRenderer content={reasoning.structured_answer} />
            </div>
          )}
        </div>
      )} */}

      {answer && (
        <div className="rounded-xl border border-slate-800 bg-gradient-to-b from-slate-900/70 to-slate-950/60 p-6">
          <h3 className="text-sm font-semibold text-slate-200 mb-3">Answer</h3>
          <div className="text-slate-100 leading-relaxed">
            <MarkdownRenderer content={answer} />
          </div>
        </div>
      )}

      {sources.length > 0 && (
        <div>
          <h3 className="text-sm font-semibold text-slate-200 mb-3">Sources ({sources.length})</h3>
          <div className="space-y-3">
            {sources.map((source) => (
              <div
                key={source.id}
                className="rounded-xl border border-slate-800 bg-slate-900/30 p-4 hover:border-slate-700 transition-colors"
              >
                <div className="flex items-start justify-between gap-3 mb-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className={`shrink-0 px-2 py-0.5 rounded-md text-[11px] font-semibold ${source.platform === 'twitter'
                        ? 'bg-sky-950 text-sky-200'
                        : source.platform === 'linkedin'
                          ? 'bg-indigo-950 text-indigo-200'
                          : 'bg-rose-950 text-rose-200'
                        }`}
                    >
                      {source.platform.toUpperCase()}
                    </span>
                    <span className="text-xs text-slate-400 truncate">@{source.source}</span>
                  </div>
                  <span className="shrink-0 text-xs text-cyan-300/90 font-medium">
                    {(source.similarity * 100).toFixed(0)}% match
                  </span>
                </div>
                <p className="text-sm text-slate-300 line-clamp-4">{source.content}</p>
                <div className="mt-3 flex items-center justify-between gap-3">
                  <time className="text-xs text-slate-500">
                    {new Date(source.postedAt).toLocaleString()}
                  </time>
                  {source.url && (
                    <a
                      href={source.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 transition-colors"
                    >
                      Open
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {!answer && !loading && !error && (
        <p className="text-center text-sm text-slate-500 py-10">
          Ask a question to retrieve the top matches from the last window, run subset reasoning, then generate a
          polished answer.
        </p>
      )}
    </div>
  )
}