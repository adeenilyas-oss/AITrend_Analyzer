import { createClient } from '@/lib/supabase/server'
import { embedQueryWithLocalService } from '@/lib/embedQuery'
import { polishFinalAnswer, reasonOverRetrievedSubset } from '@/lib/reasoning'
import { NextRequest, NextResponse } from 'next/server'
import { OpenAI } from 'openai'

interface QueryRequest {
  query: string
  daysBack?: number
  matchCount?: number
}

interface RetrievedPost {
  id: string
  content: string
  url: string | null
  similarity: number
  posted_at: string
  platform: string
  source: string
}

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body: QueryRequest = await request.json()
    const { query, daysBack = 7, matchCount = 20 } = body

    if (!query || query.trim().length === 0) {
      return NextResponse.json({ error: 'Query cannot be empty' }, { status: 400 })
    }

    if (!process.env.OPENAI_API_KEY) {
      return NextResponse.json({ error: 'OPENAI_API_KEY is not configured' }, { status: 500 })
    }

    const queryEmbedding = await embedQueryWithLocalService(query.trim())

    const { data: retrievedPosts, error: rpcError } = await supabase.rpc('match_posts_recent', {
      query_embedding: queryEmbedding,
      days_back: daysBack,
      match_count: matchCount,
    })

    if (rpcError) {
      console.error('RPC error:', rpcError)
      return NextResponse.json({ error: 'Failed to retrieve posts' }, { status: 500 })
    }

    if (!retrievedPosts || retrievedPosts.length === 0) {
      return NextResponse.json(
        {
          answer: 'No relevant posts found in the selected time window.',
          reasoning: null,
          sources: [],
          retrievalCount: 0,
        },
        { status: 200 }
      )
    }

    const posts = (retrievedPosts as RetrievedPost[]).map((post, i) => ({
      index: i + 1,
      id: post.id,
      platform: post.platform,
      source: post.source,
      content: post.content,
      url: post.url,
      similarity: post.similarity,
      posted_at: post.posted_at,
    }))

    const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY })

    const reasoning = await reasonOverRetrievedSubset(openai, query.trim(), posts)
    const answer = await polishFinalAnswer(openai, query.trim(), reasoning, posts)

    return NextResponse.json(
      {
        answer,
        reasoning,
        sources: posts.map((post) => ({
          id: post.id,
          platform: post.platform,
          source: post.source,
          content: post.content.length > 220 ? `${post.content.slice(0, 220)}…` : post.content,
          url: post.url,
          similarity: post.similarity,
          postedAt: post.posted_at,
        })),
        retrievalCount: posts.length,
      },
      { status: 200 }
    )
  } catch (error) {
    console.error('Ask API error:', error)
    const message = error instanceof Error ? error.message : 'Internal server error'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
