// Use same-origin API routes by default (empty base).
const API_BASE = process.env.NEXT_PUBLIC_API_URL || ''

export async function askQuestion(query: string, daysBack?: number, matchCount?: number) {
  const response = await fetch(`${API_BASE}/api/ask`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query, daysBack, matchCount }),
  })

  if (!response.ok) {
    const err = await response.json().catch(() => ({}))
    throw new Error((err as { error?: string }).error || `Ask API error: ${response.statusText}`)
  }

  return response.json() as Promise<{
    answer: string
    reasoning: {
      key_claims: string[]
      gaps_or_uncertainty: string
      passage_indices_used: number[]
      structured_answer: string
    } | null
    sources: Array<{
      id: string
      platform: string
      source: string
      content: string
      url: string | null
      similarity: number
      postedAt: string
    }>
    retrievalCount: number
  }>
}

export async function fetchTrends() {
  const response = await fetch(`${API_BASE}/api/trends`)

  if (!response.ok) {
    throw new Error(`Trends API error: ${response.statusText}`)
  }

  return response.json()
}

export async function fetchPosts(options?: { platform?: string; days?: number; limit?: number }) {
  const params = new URLSearchParams()
  if (options?.platform) params.set('platform', options.platform)
  if (options?.days != null) params.set('days', String(options.days))
  if (options?.limit != null) params.set('limit', String(options.limit))

  const qs = params.toString()
  const response = await fetch(`${API_BASE}/api/posts${qs ? `?${qs}` : ''}`)

  if (!response.ok) {
    throw new Error(`Posts API error: ${response.statusText}`)
  }

  return response.json() as Promise<{
    posts: Array<{
      id: string
      platform: string
      source: string
      content: string
      url: string | null
      posted_at: string
    }>
    count: number
  }>
}

export async function fetchProfiles() {
  const response = await fetch(`${API_BASE}/api/profiles`)

  if (!response.ok) {
    throw new Error(`Profiles API error: ${response.statusText}`)
  }

  return response.json()
}

export async function addProfile(platform: string, handle: string) {
  const response = await fetch(`${API_BASE}/api/profiles`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ platform, handle }),
  })

  if (!response.ok) {
    throw new Error(`Add profile error: ${response.statusText}`)
  }

  return response.json()
}

export async function removeProfile(id: string) {
  const response = await fetch(`${API_BASE}/api/profiles?id=${encodeURIComponent(id)}`, {
    method: 'DELETE',
  })

  if (!response.ok) {
    throw new Error(`Remove profile error: ${response.statusText}`)
  }

  return response.json() as Promise<{ ok: boolean }>
}
