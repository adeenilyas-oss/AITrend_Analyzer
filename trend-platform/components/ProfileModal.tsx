'use client'

type Platform = 'twitter' | 'linkedin' | 'youtube'

type Props = {
  open: boolean
  onClose: () => void
  platform: Platform
  onPlatformChange: (p: Platform) => void
  handle: string
  onHandleChange: (h: string) => void
  onSubmit: (e: React.FormEvent) => void
  submitting: boolean
}

export default function ProfileModal({
  open,
  onClose,
  platform,
  onPlatformChange,
  handle,
  onHandleChange,
  onSubmit,
  submitting,
}: Props) {
  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <button
        type="button"
        aria-label="Close"
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
      />
      <div className="relative w-full max-w-md rounded-2xl border border-slate-800 bg-slate-950 p-6 shadow-2xl shadow-black/40">
        <div className="flex items-start justify-between gap-4 mb-4">
          <div>
            <h3 className="text-lg font-semibold text-white">Add profile</h3>
            <p className="text-xs text-slate-500 mt-1">Used by scrapers to decide which accounts to track.</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-500 hover:text-slate-300 transition-colors"
          >
            ✕
          </button>
        </div>

        <form onSubmit={onSubmit} className="space-y-4">
          <div>
            <label htmlFor="platform" className="block text-sm font-medium text-slate-300 mb-2">
              Platform
            </label>
            <select
              id="platform"
              value={platform}
              onChange={(e) => onPlatformChange(e.target.value as Platform)}
              className="w-full px-3 py-2.5 bg-slate-900/60 border border-slate-800 rounded-xl text-white focus:outline-none focus:border-blue-500/70"
            >
              <option value="twitter">Twitter (X)</option>
              <option value="linkedin">LinkedIn</option>
              <option value="youtube">YouTube</option>
            </select>
          </div>

          <div>
            <label htmlFor="handle" className="block text-sm font-medium text-slate-300 mb-2">
              Handle / username
            </label>
            <input
              id="handle"
              type="text"
              value={handle}
              onChange={(e) => onHandleChange(e.target.value)}
              placeholder="e.g., AndrewYNg"
              className="w-full px-3 py-2.5 bg-slate-900/60 border border-slate-800 rounded-xl text-white placeholder-slate-600 focus:outline-none focus:border-blue-500/70"
            />
          </div>

          <div className="flex gap-3 justify-end pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-200 hover:bg-slate-800 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:bg-slate-800 disabled:text-slate-500 text-white font-medium transition-colors"
            >
              {submitting ? 'Adding…' : 'Add profile'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
