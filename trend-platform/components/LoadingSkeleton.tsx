'use client'

export function TrendSkeleton() {
  return (
    <div className="bg-slate-800 border border-slate-700 rounded-lg p-6 animate-pulse">
      <div className="flex items-start justify-between mb-3">
        <div className="h-6 bg-slate-700 rounded w-2/3" />
        <div className="h-6 bg-slate-700 rounded w-16" />
      </div>
      <div className="space-y-2 mb-4">
        <div className="h-4 bg-slate-700 rounded w-full" />
        <div className="h-4 bg-slate-700 rounded w-5/6" />
      </div>
      <div className="h-1 bg-slate-700 rounded w-full" />
    </div>
  )
}

export function PostSkeleton() {
  return (
    <div className="bg-slate-800 border border-slate-700 rounded-lg p-4 animate-pulse">
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className="h-6 bg-slate-700 rounded w-12" />
          <div className="h-4 bg-slate-700 rounded w-24" />
        </div>
      </div>
      <div className="space-y-2 mb-3">
        <div className="h-4 bg-slate-700 rounded w-full" />
        <div className="h-4 bg-slate-700 rounded w-5/6" />
        <div className="h-4 bg-slate-700 rounded w-4/6" />
      </div>
      <div className="h-4 bg-slate-700 rounded w-32" />
    </div>
  )
}

export default function LoadingSkeleton({ count = 3, type = 'trend' }: { count?: number; type?: 'trend' | 'post' }) {
  const Skeleton = type === 'trend' ? TrendSkeleton : PostSkeleton

  return (
    <div className="space-y-4">
      {Array.from({ length: count }).map((_, i) => (
        <Skeleton key={i} />
      ))}
    </div>
  )
}
