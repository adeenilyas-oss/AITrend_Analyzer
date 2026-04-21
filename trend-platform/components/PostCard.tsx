'use client'

export interface Post {
  id: string
  platform: string
  source: string
  content: string
  url?: string | null
  posted_at: string
  similarity?: number
}

const platformColors: Record<string, string> = {
  twitter: 'bg-blue-900 text-blue-200',
  linkedin: 'bg-blue-800 text-blue-100',
  youtube: 'bg-red-900 text-red-200',
}

const platformEmojis: Record<string, string> = {
  twitter: '𝕏',
  linkedin: 'in',
  youtube: '▶',
}

export default function PostCard({ post }: { post: Post }) {
  const platformColor = platformColors[post.platform] || 'bg-slate-700 text-slate-200'
  const platformEmoji = platformEmojis[post.platform] || '📱'

  return (
    <div className="bg-slate-800 border border-slate-700 rounded-lg p-4 hover:border-slate-500 transition-colors">
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-2">
          <span className={`px-2.5 py-1 rounded text-xs font-semibold ${platformColor}`}>
            {platformEmoji}
          </span>
          <span className="text-xs text-slate-400">@{post.source}</span>
        </div>
        {post.similarity && (
          <span className="text-xs text-cyan-400 font-medium">
            {(post.similarity * 100).toFixed(0)}% match
          </span>
        )}
      </div>

      <p className="text-sm text-slate-200 mb-3 line-clamp-3">{post.content}</p>

      <div className="flex items-center justify-between">
        <time className="text-xs text-slate-500">
          {new Date(post.posted_at).toLocaleDateString()} at{' '}
          {new Date(post.posted_at).toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
          })}
        </time>
        {post.url && (
          <a
            href={post.url}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs px-2 py-1 bg-slate-700 hover:bg-slate-600 rounded transition-colors text-slate-300"
          >
            View →
          </a>
        )}
      </div>
    </div>
  )
}
