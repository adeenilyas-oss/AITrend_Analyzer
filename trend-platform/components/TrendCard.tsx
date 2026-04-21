'use client'

export interface Trend {
  id: string
  title: string
  summary: string
  score: number
  created_at: string
}

export default function TrendCard({ trend }: { trend: Trend }) {
  const scorePercentage = Math.min(100, Math.max(0, trend.score * 100))

  return (
    <div className="bg-gradient-to-br from-slate-800 to-slate-900 border border-slate-700 rounded-lg p-6 hover:border-blue-500 transition-colors group">
      <div className="flex items-start justify-between mb-3">
        <h3 className="text-lg font-semibold text-white group-hover:text-blue-400 transition-colors flex-1">
          {trend.title}
        </h3>
        <div className="ml-3 px-3 py-1 bg-blue-600 text-xs font-bold rounded-full">
          {scorePercentage.toFixed(0)}%
        </div>
      </div>

      <p className="text-sm text-slate-300 mb-4 line-clamp-2">{trend.summary}</p>

      <div className="flex items-center justify-between text-xs text-slate-400">
        <span>Trending Now</span>
        <time dateTime={trend.created_at}>
          {new Date(trend.created_at).toLocaleDateString()}
        </time>
      </div>

      {/* Trend indicator bar */}
      <div className="mt-3 h-1 bg-slate-700 rounded-full overflow-hidden">
        <div
          className="h-full bg-gradient-to-r from-blue-500 to-cyan-500 rounded-full transition-all"
          style={{ width: `${scorePercentage}%` }}
        />
      </div>
    </div>
  )
}
