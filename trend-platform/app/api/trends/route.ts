import { createClient } from '@/lib/supabase/server'
import { NextRequest, NextResponse } from 'next/server'

export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Get trends from the last 7 days
    const { data: trends, error } = await supabase
      .from('trends')
      .select('*')
      .gte('created_at', new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString())
      .order('score', { ascending: false })
      .limit(10)

    if (error) {
      console.error('Trends fetch error:', error)
      return NextResponse.json(
        { error: 'Failed to fetch trends' },
        { status: 500 }
      )
    }

    return NextResponse.json(
      {
        trends: trends || [],
        count: trends?.length || 0,
      },
      { status: 200 }
    )
  } catch (error) {
    console.error('Trends API error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
