import { createClient } from '@/lib/supabase/server'
import { NextRequest, NextResponse } from 'next/server'

const PLATFORMS = new Set(['twitter', 'linkedin', 'youtube'])

interface PostInput {
  platform: string
  source: string
  content: string
  url?: string | null
  posted_at: string
  embedding: number[]
}

function normalizePost(raw: unknown): PostInput | null {
  if (!raw || typeof raw !== 'object') return null
  const p = raw as Record<string, unknown>

  const platform = typeof p.platform === 'string' ? p.platform.trim().toLowerCase() : ''
  const source = typeof p.source === 'string' ? p.source.trim() : ''
  const content = typeof p.content === 'string' ? p.content.trim() : ''
  const posted_at = typeof p.posted_at === 'string' ? p.posted_at.trim() : ''
  const url = typeof p.url === 'string' && p.url.trim().length > 0 ? p.url.trim() : null
  const embedding = p.embedding

  if (!PLATFORMS.has(platform)) return null
  if (!source || !content || !posted_at) return null
  if (!Array.isArray(embedding) || embedding.length !== 384) return null
  if (Number.isNaN(Date.parse(posted_at))) return null

  return { platform, source, content, posted_at, url, embedding }
}

export async function POST(request: NextRequest) {
  try {
    const ingestSecret = process.env.INGEST_SECRET?.trim()
    if (ingestSecret) {
      const auth = request.headers.get('authorization') || ''
      if (auth !== `Bearer ${ingestSecret}`) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
      }
    }

    const { posts } = await request.json()

    if (!Array.isArray(posts) || posts.length === 0) {
      return NextResponse.json({ error: 'Invalid posts array' }, { status: 400 })
    }

    const normalized = posts.map(normalizePost).filter(Boolean) as PostInput[]

    const seenUrls = new Set<string>()
    const validPosts: PostInput[] = []
    for (const p of normalized) {
      if (p.url) {
        if (seenUrls.has(p.url)) continue
        seenUrls.add(p.url)
      }
      validPosts.push(p)
    }

    if (validPosts.length === 0) {
      return NextResponse.json(
        {
          error:
            'No valid posts. Each post needs platform (twitter|linkedin|youtube), source, content, posted_at (ISO), embedding (384 floats), optional url.',
        },
        { status: 400 }
      )
    }

    const supabase = await createClient()

    const rows = validPosts.map((post) => ({
      platform: post.platform,
      source: post.source,
      content: post.content,
      url: post.url,
      posted_at: post.posted_at,
      embedding: post.embedding,
    }))

    const withUrl = rows.filter((r) => r.url)
    const withoutUrl = rows.filter((r) => !r.url)

    let stored = 0

    if (withUrl.length > 0) {
      const { data, error } = await supabase
        .from('posts')
        .upsert(withUrl, { onConflict: 'url' })
        .select('id')

      if (error) {
        console.error('Supabase upsert error:', error)
        return NextResponse.json({ error: error.message }, { status: 500 })
      }
      stored += data?.length ?? 0
    }

    if (withoutUrl.length > 0) {
      const { data, error } = await supabase.from('posts').insert(withoutUrl).select('id')

      if (error) {
        console.error('Supabase insert error:', error)
        return NextResponse.json({ error: error.message }, { status: 500 })
      }
      stored += data?.length ?? 0
    }

    return NextResponse.json(
      {
        received: posts.length,
        valid: validPosts.length,
        stored,
        message: 'Ingest complete',
      },
      { status: 200 }
    )
  } catch (error) {
    console.error('Ingest API error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
