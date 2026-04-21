import { createClient } from '@/lib/supabase/server'
import { NextRequest, NextResponse } from 'next/server'

const PLATFORMS = new Set(['twitter', 'linkedin', 'youtube'])

export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const searchParams = request.nextUrl.searchParams
    const platformRaw = searchParams.get('platform')
    const platform =
      platformRaw && PLATFORMS.has(platformRaw) ? platformRaw : undefined

    const days = Math.min(90, Math.max(1, parseInt(searchParams.get('days') || '7', 10)))
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get('limit') || '50', 10)))

    const cutoffDate = new Date()
    cutoffDate.setDate(cutoffDate.getDate() - days)

    let query = supabase
      .from('posts')
      .select('id, platform, source, content, url, posted_at')
      .gte('posted_at', cutoffDate.toISOString())
      .order('posted_at', { ascending: false })
      .limit(limit)

    if (platform) {
      query = query.eq('platform', platform)
    }

    const { data: posts, error } = await query

    if (error) {
      console.error('Posts fetch error:', error)
      return NextResponse.json({ error: 'Failed to fetch posts' }, { status: 500 })
    }

    return NextResponse.json(
      {
        posts: posts || [],
        count: posts?.length || 0,
      },
      { status: 200 }
    )
  } catch (error) {
    console.error('Posts API error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
