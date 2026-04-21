'use client'

import { useEffect, useState } from 'react'
import Sidebar from '@/components/Sidebar'
import ProfileModal from '@/components/ProfileModal'
import { addProfile, fetchProfiles, removeProfile } from '@/lib/api'

interface Profile {
  id: string
  platform: string
  handle: string
  created_at: string
}

export default function SourcesPage() {
  const [profiles, setProfiles] = useState<Profile[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showModal, setShowModal] = useState(false)
  const [platform, setPlatform] = useState<'twitter' | 'linkedin' | 'youtube'>('twitter')
  const [handle, setHandle] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    loadProfiles()
  }, [])

  async function loadProfiles() {
    try {
      setLoading(true)
      const data = await fetchProfiles()
      setProfiles(data.profiles || [])
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load profiles')
    } finally {
      setLoading(false)
    }
  }

  async function handleAddProfile(e: React.FormEvent) {
    e.preventDefault()

    if (!handle.trim()) {
      setError('Please enter a handle')
      return
    }

    try {
      setSubmitting(true)
      setError(null)

      const result = await addProfile(platform, handle.trim())
      setProfiles((prev) => [result.profile, ...prev])
      setHandle('')
      setShowModal(false)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add profile')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleRemove(id: string) {
    const ok = window.confirm('Remove this tracked profile?')
    if (!ok) return

    try {
      setError(null)
      await removeProfile(id)
      setProfiles((prev) => prev.filter((p) => p.id !== id))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to remove profile')
    }
  }

  const platformColors: Record<string, string> = {
    twitter: 'bg-sky-950 text-sky-200',
    linkedin: 'bg-indigo-950 text-indigo-200',
    youtube: 'bg-rose-950 text-rose-200',
  }

  return (
    <div className="flex min-h-screen bg-slate-950 text-slate-50">
      <Sidebar />

      <main className="flex-1 overflow-y-auto">
        <header className="sticky top-0 z-10 border-b border-slate-900 bg-slate-950/80 backdrop-blur px-8 py-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-3xl font-semibold tracking-tight text-white">Sources</h2>
              <p className="text-slate-400 mt-1 text-sm">Profiles your scrapers can target next.</p>
            </div>
            <button
              type="button"
              onClick={() => setShowModal(true)}
              className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium transition-colors shadow-lg shadow-blue-900/20"
            >
              Add profile
            </button>
          </div>
        </header>

        <div className="p-8 max-w-5xl mx-auto">
          {error && (
            <div className="mb-6 p-4 bg-red-950/40 border border-red-900/60 text-red-100 rounded-xl text-sm">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {loading
              ? Array.from({ length: 3 }).map((_, i) => (
                  <div key={i} className="rounded-xl border border-slate-900 bg-slate-950/40 p-5 animate-pulse">
                    <div className="h-5 bg-slate-900 rounded w-2/3 mb-3" />
                    <div className="h-4 bg-slate-900 rounded w-1/2" />
                  </div>
                ))
              : profiles.length > 0
                ? profiles.map((profile) => (
                    <div
                      key={profile.id}
                      className="rounded-xl border border-slate-900 bg-gradient-to-b from-slate-950/60 to-slate-950/20 p-5 hover:border-slate-800 transition-colors"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <span
                            className={`inline-flex px-2 py-0.5 rounded-md text-[11px] font-semibold ${
                              platformColors[profile.platform] || 'bg-slate-900 text-slate-200'
                            }`}
                          >
                            {profile.platform.toUpperCase()}
                          </span>
                          <p className="mt-3 text-sm font-semibold text-white truncate">@{profile.handle}</p>
                          <p className="mt-2 text-xs text-slate-500">
                            Added {new Date(profile.created_at).toLocaleDateString()}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemove(profile.id)}
                          className="shrink-0 text-xs px-2 py-1 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 hover:bg-slate-800 transition-colors"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  ))
                : (
                    <div className="col-span-full rounded-xl border border-slate-900 bg-slate-950/40 p-10 text-center text-slate-400 text-sm">
                      No profiles yet. Add one to start wiring scrapers to a dynamic allowlist.
                    </div>
                  )}
          </div>
        </div>

        <ProfileModal
          open={showModal}
          onClose={() => setShowModal(false)}
          platform={platform}
          onPlatformChange={setPlatform}
          handle={handle}
          onHandleChange={setHandle}
          onSubmit={handleAddProfile}
          submitting={submitting}
        />
      </main>
    </div>
  )
}
