'use client'

import { useEffect, useMemo, useState } from 'react'
import Sidebar from '@/components/Sidebar'
import TrendCard, { Trend } from '@/components/TrendCard'
import PostCard, { Post } from '@/components/PostCard'
import { TrendSkeleton, PostSkeleton } from '@/components/LoadingSkeleton'
import { fetchPosts, fetchTrends } from '@/lib/api'

type PlatformFilter = 'all' | 'twitter' | 'linkedin' | 'youtube'

export default function Dashboard() {
  const [trends, setTrends] = useState<Trend[]>([])
  const [recentPosts, setRecentPosts] = useState<Post[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [timeFilter, setTimeFilter] = useState<'24h' | '7d'>('7d')
  const [platform, setPlatform] = useState<PlatformFilter>('all')

  const days = useMemo(() => (timeFilter === '24h' ? 1 : 7), [timeFilter])

  useEffect(() => {
    let cancelled = false

    async function loadData() {
      try {
        setLoading(true)
        setError(null)

        const [trendsData, postsData] = await Promise.all([
          fetchTrends(),
          fetchPosts({
            days,
            limit: 50,
            ...(platform === 'all' ? {} : { platform }),
          }),
        ])

        if (cancelled) return

        setTrends(trendsData.trends || [])
        setRecentPosts(postsData.posts || [])
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Failed to load data')
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    loadData()
    return () => {
      cancelled = true
    }
  }, [days, platform])

  const platformButton = (key: PlatformFilter, label: string) => (
    <button
      key={key}
      type="button"
      onClick={() => setPlatform(key)}
      className={`px-3 py-2 rounded-lg text-sm transition-colors ${
        platform === key
          ? 'bg-blue-600 text-white'
          : 'bg-slate-900 text-slate-300 border border-slate-800 hover:bg-slate-800'
      }`}
    >
      {label}
    </button>
  )

  return (
    <div className="flex min-h-screen bg-slate-950 text-slate-50">
      <Sidebar />

      <main className="flex-1 overflow-y-auto">
        <header className="sticky top-0 z-10 border-b border-slate-900 bg-slate-950/80 backdrop-blur px-8 py-6">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <h2 className="text-3xl font-semibold tracking-tight text-white">Dashboard</h2>
              <p className="text-slate-400 mt-1 text-sm">
                Trends are refreshed by the trend engine; posts are filtered strictly by{' '}
                <span className="text-slate-300">posted_at</span>.
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-end">
              <div className="flex flex-wrap gap-2">
                {platformButton('all', 'All')}
                {platformButton('twitter', 'X')}
                {platformButton('linkedin', 'LinkedIn')}
                {platformButton('youtube', 'YouTube')}
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setTimeFilter('24h')}
                  className={`px-4 py-2 rounded-lg text-sm transition-colors ${
                    timeFilter === '24h'
                      ? 'bg-blue-600 text-white'
                      : 'bg-slate-900 text-slate-300 border border-slate-800 hover:bg-slate-800'
                  }`}
                >
                  Last 24h
                </button>
                <button
                  type="button"
                  onClick={() => setTimeFilter('7d')}
                  className={`px-4 py-2 rounded-lg text-sm transition-colors ${
                    timeFilter === '7d'
                      ? 'bg-blue-600 text-white'
                      : 'bg-slate-900 text-slate-300 border border-slate-800 hover:bg-slate-800'
                  }`}
                >
                  Last 7d
                </button>
              </div>
            </div>
          </div>
        </header>

        <div className="p-8">
          {error && (
            <div className="mb-6 p-4 bg-red-950/40 border border-red-900/60 text-red-100 rounded-xl text-sm">
              {error}
            </div>
          )}

          <section className="mb-12">
            <div className="flex items-end justify-between gap-4 mb-4">
              <h3 className="text-lg font-semibold text-white">Emerging trends</h3>
              <span className="text-xs text-slate-500">Top signals (last 7d, trend rows)</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
              {loading
                ? Array.from({ length: 3 }).map((_, i) => <TrendSkeleton key={i} />)
                : trends.length > 0
                  ? trends.map((trend) => <TrendCard key={trend.id} trend={trend} />)
                  : (
                      <div className="col-span-full rounded-xl border border-slate-900 bg-slate-950/40 p-10 text-center text-slate-400 text-sm">
                        No trends yet. Run <span className="text-slate-200">python trend_engine.py</span> after you
                        ingest posts.
                      </div>
                    )}
            </div>
          </section>

          <section>
            <div className="flex items-end justify-between gap-4 mb-4">
              <h3 className="text-lg font-semibold text-white">Recent posts</h3>
              <span className="text-xs text-slate-500">
                Window: {timeFilter === '24h' ? '24 hours' : '7 days'} · Max 50
              </span>
            </div>
            <div className="space-y-3">
              {loading
                ? Array.from({ length: 5 }).map((_, i) => <PostSkeleton key={i} />)
                : recentPosts.length > 0
                  ? recentPosts.map((post) => <PostCard key={post.id} post={post} />)
                  : (
                      <div className="rounded-xl border border-slate-900 bg-slate-950/40 p-10 text-center text-slate-400 text-sm">
                        No posts in this window. Ingest content via the Python pipeline.
                      </div>
                    )}
            </div>
          </section>
        </div>
      </main>
    </div>
  )
}
