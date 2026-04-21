'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'

export default function UserMenu() {
  const router = useRouter()
  const [email, setEmail] = useState<string | null>(null)

  useEffect(() => {
    const supabase = createClient()
    supabase.auth.getUser().then(({ data }) => {
      setEmail(data.user?.email ?? null)
    })
  }, [])

  async function signOut() {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push('/login')
    router.refresh()
  }

  return (
    <div className="space-y-3">
      <div className="text-xs text-slate-500 truncate" title={email ?? undefined}>
        {email ? email : 'Signed in'}
      </div>
      <div className="flex flex-col gap-2">
        <Link
          href="/login"
          className="text-center text-xs px-3 py-2 rounded-xl border border-slate-800 text-slate-300 hover:bg-slate-900 transition-colors"
        >
          Switch account
        </Link>
        <button
          type="button"
          onClick={() => void signOut()}
          className="text-xs px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-200 hover:bg-slate-800 transition-colors"
        >
          Sign out
        </button>
      </div>
    </div>
  )
}
