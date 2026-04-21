// 'use client'

// import { useState } from 'react'
// import Link from 'next/link'
// import { useRouter } from 'next/navigation'
// import { createClient } from '@/lib/supabase/client'

// export default function SignupPage() {
//   const router = useRouter()

//   const [email, setEmail] = useState('')
//   const [password, setPassword] = useState('')
//   const [error, setError] = useState<string | null>(null)
//   const [loading, setLoading] = useState(false)

//   async function onSubmit(e: React.FormEvent) {
//     e.preventDefault()
//     setError(null)
//     setLoading(true)

//     try {
//       const supabase = createClient()
//       const { error: signUpError } = await supabase.auth.signUp({
//         email: email.trim(),
//         password,
//       })

//       if (signUpError) {
//         setError(signUpError.message)
//         return
//       }

//       // Success → redirect to dashboard
//       router.push('/dashboard')
//       router.refresh()
//     } finally {
//       setLoading(false)
//     }
//   }

//   return (
//     <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 text-slate-50 flex items-center justify-center p-6 overflow-hidden">
//       {/* Background decorative blobs */}
//       <div className="absolute inset-0 overflow-hidden pointer-events-none">
//         <div className="absolute top-0 left-1/4 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl animate-pulse"></div>
//         <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-cyan-500/10 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '1s' }}></div>
//       </div>

//       <div className="relative z-10 w-full max-w-md">
//         {/* Logo + Title with custom animations */}
//         <div className="mb-12 text-center">
//           <style jsx global>{`
//             @keyframes pixelDissolve {
//               0% {
//                 opacity: 0;
//                 transform: scale(0.5) rotateZ(-5deg);
//               }
//               50% {
//                 opacity: 0.5;
//               }
//               100% {
//                 opacity: 1;
//                 transform: scale(1) rotateZ(0deg);
//               }
//             }
//             @keyframes shimmer {
//               0%, 100% {
//                 background-position: 0% 50%;
//               }
//               50% {
//                 background-position: 100% 50%;
//               }
//             }
//             .animate-pixel-dissolve {
//               animation: pixelDissolve 1.2s cubic-bezier(0.34, 1.56, 0.64, 1) forwards;
//             }
//             .shimmer-text {
//               background: linear-gradient(90deg, #60a5fa, #fff, #60a5fa);
//               background-size: 200% 100%;
//               animation: shimmer 3s ease-in-out infinite;
//               -webkit-background-clip: text;
//               -webkit-text-fill-color: transparent;
//               background-clip: text;
//             }
//           `}</style>

//           <div className="inline-block">
//             <h1 className="text-5xl md:text-6xl font-black tracking-tighter mb-2 animate-pixel-dissolve">
//               <span className="shimmer-text">nexus</span>
//             </h1>
//             <div className="h-1 w-24 mx-auto bg-gradient-to-r from-blue-500 to-cyan-400 rounded-full"></div>
//           </div>

//           <p className="mt-6 text-sm text-slate-400 font-light tracking-wide">
//             AI-Powered Trend Intelligence Platform
//           </p>
//         </div>

//         <div className="rounded-2xl border border-slate-800/60 bg-slate-950/60 backdrop-blur-md p-8 shadow-2xl shadow-black/50">
//           <div className="mb-8">
//             <h2 className="text-2xl font-bold text-white mb-2">Create your account</h2>
//             <p className="text-sm text-slate-400">
//               Join nexus and unlock AI-driven insights into emerging trends
//             </p>
//           </div>

//           <form onSubmit={onSubmit} className="space-y-5">
//             <div>
//               <label className="block text-sm font-semibold text-slate-300 mb-3" htmlFor="email">
//                 Email address
//               </label>
//               <input
//                 id="email"
//                 type="email"
//                 autoComplete="email"
//                 value={email}
//                 onChange={(e) => setEmail(e.target.value)}
//                 className="w-full rounded-xl border border-slate-700 bg-slate-900/40 px-4 py-3 text-sm text-white placeholder-slate-500 outline-none transition-all focus:border-blue-500/70 focus:ring-2 focus:ring-blue-500/20 hover:border-slate-600"
//                 placeholder="you@example.com"
//                 required
//               />
//             </div>

//             <div>
//               <label className="block text-sm font-semibold text-slate-300 mb-3" htmlFor="password">
//                 Password
//               </label>
//               <input
//                 id="password"
//                 type="password"
//                 autoComplete="new-password"
//                 value={password}
//                 onChange={(e) => setPassword(e.target.value)}
//                 className="w-full rounded-xl border border-slate-700 bg-slate-900/40 px-4 py-3 text-sm text-white placeholder-slate-500 outline-none transition-all focus:border-blue-500/70 focus:ring-2 focus:ring-blue-500/20 hover:border-slate-600"
//                 placeholder="••••••••"
//                 required
//                 minLength={8}
//               />
//               <p className="mt-2 text-xs text-slate-500">
//                 Minimum 8 characters
//               </p>
//             </div>

//             {error && (
//               <div className="rounded-xl border border-red-900/60 bg-red-950/30 px-4 py-3 text-sm text-red-100">
//                 <p className="font-medium">Error</p>
//                 <p className="text-xs mt-1">{error}</p>
//               </div>
//             )}

//             <button
//               type="submit"
//               disabled={loading}
//               className="w-full rounded-xl bg-gradient-to-r from-blue-600 to-blue-500 px-4 py-3 text-sm font-semibold text-white hover:from-blue-500 hover:to-blue-400 disabled:from-slate-800 disabled:to-slate-800 disabled:text-slate-500 transition-all shadow-lg shadow-blue-900/30 hover:shadow-lg hover:shadow-blue-900/50 disabled:shadow-none transform hover:scale-[1.02] disabled:scale-100"
//             >
//               {loading ? (
//                 <span className="flex items-center justify-center gap-2">
//                   <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"></span>
//                   Creating account...
//                 </span>
//               ) : (
//                 'Create account'
//               )}
//             </button>
//           </form>

//           <div className="mt-8 border-t border-slate-800/40 pt-6">
//             <p className="text-center text-sm text-slate-500">
//               Already have an account?{' '}
//               <Link
//                 className="font-semibold text-blue-400 hover:text-blue-300 transition-colors"
//                 href="/login"
//               >
//                 Sign in
//               </Link>
//             </p>
//           </div>
//         </div>

//         {/* <p className="mt-6 text-center text-xs text-slate-600">
//           By signing up, you agree to our Terms of Service and Privacy Policy
//         </p> */}
//       </div>
//     </div>
//   )
// }


































'use client'

import { useState, useEffect, useRef } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

type LogoPhase = 'pixel' | 'crossfade' | 'shining' | 'settled'

function PrismLogo() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [phase, setPhase] = useState<LogoPhase>('pixel')

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    let raf: number

    async function init() {
      /* Wait for fonts so the offscreen canvas measures correctly */
      await document.fonts.ready

      const DPR = Math.min(window.devicePixelRatio ?? 1, 2)
      const W = 340
      const H = 110
      canvas!.width  = W * DPR
      canvas!.height = H * DPR
      canvas!.style.width  = `${W}px`
      canvas!.style.height = `${H}px`

      const ctx = canvas!.getContext('2d')!
      ctx.scale(DPR, DPR)

      /* ── Off-screen: sample which pixels belong to the word ── */
      const off = document.createElement('canvas')
      off.width  = W
      off.height = H
      const octx = off.getContext('2d')!
      octx.fillStyle = '#fff'
      octx.font = '900 80px "DM Sans", "Outfit", system-ui, sans-serif'
      octx.textAlign    = 'center'
      octx.textBaseline = 'middle'
      octx.fillText('prism', W / 2, H / 2)

      const { data: px } = octx.getImageData(0, 0, W, H)
      const STEP = 5
      const targets: { x: number; y: number }[] = []

      for (let y = 0; y < H; y += STEP)
        for (let x = 0; x < W; x += STEP)
          if (px[(y * W + x) * 4 + 3] > 100) targets.push({ x, y })

      /* ── Build particles with chaotic start positions ── */
      type Particle = {
        sx: number; sy: number
        tx: number; ty: number
        hue: number; drift: number
      }
      const particles: Particle[] = targets.map(t => ({
        tx: t.x, ty: t.y,
        /* start anywhere in a wide field – some fly in from far away */
        sx: W / 2 + (Math.random() - 0.5) * W  * 5,
        sy: H / 2 + (Math.random() - 0.5) * H  * 8,
        hue:  195 + Math.random() * 75, /* blue → cyan → violet */
        drift: 0.6 + Math.random() * 0.4,
      }))

      /* ── Canvas animation ── */
      const DURATION = 1800
      let t0: number | null = null

      /* ease-in-out with slight elastic settle */
      const ease = (t: number) => {
        const c1 = 1.70158
        const c3 = c1 + 1
        return t === 0 ? 0 : t === 1 ? 1
          : t < 0.5
            ? (Math.pow(2 * t, 3) * ((c3 + 1) * 2 * t - c3)) / 2
            : (Math.pow(2 * t - 2, 3) * ((c3 + 1) * (t * 2 - 2) + c3) + 2) / 2
      }

      function frame(ts: number) {
        if (!t0) t0 = ts
        const raw = Math.min((ts - t0) / DURATION, 1)
        const e   = ease(raw)

        ctx.clearRect(0, 0, W, H)

        for (const p of particles) {
          const cx = p.sx + (p.tx - p.sx) * e
          const cy = p.sy + (p.ty - p.sy) * e
          const alpha     = 0.12 + e * 0.88
          const lightness = 45  + e * 42
          const sat       = 75  + e * 20
          ctx.fillStyle = `hsla(${p.hue},${sat}%,${lightness}%,${alpha})`
          ctx.fillRect(cx, cy, STEP - 1, STEP - 1)
        }

        if (raw < 1) {
          raf = requestAnimationFrame(frame)
        } else {
          /* Hold formed state 300 ms → crossfade 500 ms → shine → settle */
          setTimeout(() => setPhase('crossfade'), 300)
          setTimeout(() => setPhase('shining'),   700)
          setTimeout(() => setPhase('settled'),   1780)
        }
      }

      raf = requestAnimationFrame(frame)
    }

    init()
    return () => cancelAnimationFrame(raf)
  }, [])

  const showText  = phase !== 'pixel'
  const showCanvas = phase === 'pixel' || phase === 'crossfade'

  return (
    <div className="relative flex items-center justify-center select-none"
         style={{ width: 340, height: 110 }}>

      {/* Canvas layer */}
      <canvas
        ref={canvasRef}
        className="absolute"
        style={{
          opacity:    showCanvas ? 1 : 0,
          transition: 'opacity 0.55s ease',
          pointerEvents: 'none',
        }}
      />

      {/* CSS text layer */}
      <h1
        className={[
          'absolute m-0 p-0 leading-none tracking-tight',
          'text-[80px] font-black',
          phase === 'shining' ? 'logo-shining' : '',
          phase === 'settled' ? 'logo-settled' : '',
        ].join(' ')}
        style={{
          fontFamily: '"DM Sans", "Outfit", system-ui, sans-serif',
          fontWeight: 900,
          opacity:    showText ? 1 : 0,
          transition: phase === 'crossfade' ? 'opacity 0.45s ease' : 'none',
          /* fallback colour before gradient kicks in */
          color: '#93c5fd',
        }}
      >
        prism
      </h1>
    </div>
  )
}

/* ══════════════════════════════════════════════════════════════
   SIGNUP PAGE
══════════════════════════════════════════════════════════════ */
export default function SignupPage() {
  const router  = useRouter()
  const [email,    setEmail]    = useState('')
  const [password, setPassword] = useState('')
  const [error,    setError]    = useState<string | null>(null)
  const [loading,  setLoading]  = useState(false)

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setLoading(true)
    try {
      const supabase = createClient()
      const { error: signUpError } = await supabase.auth.signUp({
        email: email.trim(),
        password,
      })
      if (signUpError) { setError(signUpError.message); return }
      router.push('/dashboard')
      router.refresh()
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      {/* ── Global styles ─────────────────────────────────────── */}
      <style jsx global>{`
        /* Google Fonts — DM Sans for the logo and body */
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@300;400;500;600;700;900&display=swap');

        /* ── Shine sweep ───────────────────────────────────── */
        @keyframes shineSwipe {
          0%   { background-position: 220% center; }
          100% { background-position: -80% center; }
        }

        .logo-shining {
          background: linear-gradient(
            90deg,
            #60a5fa   0%,
            #93c5fd  20%,
            #e0f2fe  38%,
            #ffffff  45%,   /* blazing white peak */
            #f0f9ff  50%,
            #ffffff  55%,
            #bae6fd  68%,
            #7dd3fc  82%,
            #38bdf8 100%
          );
          background-size: 350% 100%;
          -webkit-background-clip: text;
                  background-clip: text;
          -webkit-text-fill-color: transparent;
          animation: shineSwipe 1.1s cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }

        /* ── Settled prismatic gradient ────────────────────── */
        .logo-settled {
          background: linear-gradient(
            125deg,
            #7dd3fc  0%,
            #bae6fd 30%,
            #c7d2fe 55%,
            #a5b4fc 80%,
            #818cf8 100%
          );
          -webkit-background-clip: text;
                  background-clip: text;
          -webkit-text-fill-color: transparent;
        }

        /* ── Ambient blob float ────────────────────────────── */
        @keyframes drift {
          0%,100% { transform: translate(0,0)   scale(1);   }
          33%     { transform: translate(12px,-18px) scale(1.04); }
          66%     { transform: translate(-8px, 10px) scale(0.97); }
        }
        .blob { will-change: transform; }
        .blob-a { animation: drift 9s  ease-in-out infinite; }
        .blob-b { animation: drift 12s ease-in-out infinite; animation-delay: -4s; }
        .blob-c { animation: drift 10s ease-in-out infinite; animation-delay: -7s; }

        /* ── Input glow ────────────────────────────────────── */
        .prism-input:focus {
          border-color: rgba(99, 179, 255, 0.45);
          box-shadow: 0 0 0 3px rgba(99, 179, 255, 0.10),
                      inset 0 1px 0 rgba(255,255,255,0.03);
        }

        /* ── Submit button shimmer on hover ────────────────── */
        @keyframes btnShimmer {
          0%   { background-position: 200% center; }
          100% { background-position: -200% center; }
        }
        .prism-btn:hover:not(:disabled) {
          background: linear-gradient(90deg,
            #3b82f6 0%, #06b6d4 30%, #3b82f6 60%, #06b6d4 100%);
          background-size: 300% 100%;
          animation: btnShimmer 1.4s linear infinite;
        }

        /* ── Source pill pulse ─────────────────────────────── */
        @keyframes pillIn {
          from { opacity: 0; transform: translateY(6px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        .pill { animation: pillIn 0.5s ease both; }
        .pill:nth-child(1) { animation-delay: 3.4s; }
        .pill:nth-child(2) { animation-delay: 3.55s; }
        .pill:nth-child(3) { animation-delay: 3.7s; }

        /* ── Feature cards slide up ────────────────────────── */
        @keyframes cardIn {
          from { opacity: 0; transform: translateY(10px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        .feat-card { animation: cardIn 0.45s ease both; }
        .feat-card:nth-child(1) { animation-delay: 3.8s; }
        .feat-card:nth-child(2) { animation-delay: 3.95s; }
        .feat-card:nth-child(3) { animation-delay: 4.1s; }
      `}</style>

      <div className="relative min-h-screen overflow-hidden
                      bg-[#080c14] text-slate-50
                      flex items-center justify-center p-6">

        {/* ── Ambient depth layer ──────────────────────────── */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden"
             aria-hidden="true">
          {/* Blobs */}
          <div className="blob blob-a absolute top-[-15%] left-[5%]
                          w-[600px] h-[600px] rounded-full
                          bg-blue-600/[0.07] blur-[130px]" />
          <div className="blob blob-b absolute bottom-[-20%] right-[0%]
                          w-[700px] h-[700px] rounded-full
                          bg-indigo-500/[0.06] blur-[150px]" />
          <div className="blob blob-c absolute top-[35%] left-[55%]
                          w-[450px] h-[450px] rounded-full
                          bg-cyan-400/[0.05] blur-[110px]" />

          {/* Subtle dot grid */}
          <div className="absolute inset-0 opacity-[0.018]"
               style={{
                 backgroundImage:
                   'radial-gradient(circle, #fff 1px, transparent 1px)',
                 backgroundSize: '32px 32px',
               }} />

          {/* Vignette */}
          <div className="absolute inset-0"
               style={{
                 background:
                   'radial-gradient(ellipse 80% 70% at 50% 50%, transparent 40%, #080c14 100%)',
               }} />
        </div>

        {/* ── Content ─────────────────────────────────────── */}
        <div className="relative z-10 w-full max-w-[420px] flex flex-col items-center gap-0">

          {/* Logo block */}
          <div className="flex flex-col items-center mb-2">
            <PrismLogo />

            {/* Tagline divider */}
            <div className="flex items-center gap-3 mt-1">
              <div className="h-px w-12 bg-gradient-to-r from-transparent via-slate-700 to-slate-700" />
              <p className="text-[10px] uppercase tracking-[0.22em] text-slate-500 font-medium whitespace-nowrap">
                AI Trend Intelligence
              </p>
              <div className="h-px w-12 bg-gradient-to-l from-transparent via-slate-700 to-slate-700" />
            </div>
          </div>

          {/* Source pills */}
          <div className="flex items-center gap-2 mb-8 mt-5">
            {[
              { label: 'LinkedIn',   dot: '#0a66c2' },
              { label: 'X · Twitter', dot: '#e7e9ea' },
              { label: 'YouTube',    dot: '#ff0000' },
            ].map(s => (
              <span
                key={s.label}
                className="pill opacity-0 flex items-center gap-1.5
                           rounded-full border border-slate-700/50
                           bg-slate-900/40 px-3 py-1
                           text-[10px] font-medium text-slate-400
                           backdrop-blur"
              >
                <span
                  className="inline-block w-1.5 h-1.5 rounded-full"
                  style={{ background: s.dot }}
                />
                {s.label}
              </span>
            ))}
          </div>

          {/* ── Card ─────────────────────────────────────── */}
          <div className="w-full rounded-2xl
                          border border-white/[0.06]
                          bg-white/[0.03] backdrop-blur-2xl
                          p-8 shadow-2xl shadow-black/70
                          ring-1 ring-inset ring-white/[0.04]">

            <div className="mb-7">
              <h2 className="text-[18px] font-bold text-white tracking-tight mb-1.5"
                  style={{ fontFamily: '"DM Sans", system-ui, sans-serif' }}>
                Create your account
              </h2>
              <p className="text-[13px] text-slate-400 leading-relaxed">
                Unlock AI-driven insights into trends shaping your industry — sourced live across platforms.
              </p>
            </div>

            <form onSubmit={onSubmit} className="space-y-5">

              {/* Email */}
              <div>
                <label
                  htmlFor="email"
                  className="block text-[10px] font-semibold uppercase tracking-[0.14em]
                             text-slate-500 mb-2"
                >
                  Email address
                </label>
                <input
                  id="email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  className="prism-input w-full rounded-xl
                             border border-slate-700/60
                             bg-slate-900/50
                             px-4 py-3 text-sm text-white
                             placeholder-slate-600
                             outline-none transition-all duration-200
                             hover:border-slate-600"
                  placeholder="you@company.com"
                  required
                />
              </div>

              {/* Password */}
              <div>
                <label
                  htmlFor="password"
                  className="block text-[10px] font-semibold uppercase tracking-[0.14em]
                             text-slate-500 mb-2"
                >
                  Password
                </label>
                <input
                  id="password"
                  type="password"
                  autoComplete="new-password"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  className="prism-input w-full rounded-xl
                             border border-slate-700/60
                             bg-slate-900/50
                             px-4 py-3 text-sm text-white
                             placeholder-slate-600
                             outline-none transition-all duration-200
                             hover:border-slate-600"
                  placeholder="••••••••"
                  required
                  minLength={8}
                />
                <p className="mt-1.5 text-[11px] text-slate-600">
                  Minimum 8 characters
                </p>
              </div>

              {/* Error */}
              {error && (
                <div className="rounded-xl border border-red-800/40
                                bg-red-950/25 px-4 py-3">
                  <p className="text-[11px] font-semibold text-red-400 mb-0.5">
                    Sign-up failed
                  </p>
                  <p className="text-[11px] text-red-300/70">{error}</p>
                </div>
              )}

              {/* CTA */}
              <button
                type="submit"
                disabled={loading}
                className="prism-btn w-full rounded-xl px-4 py-3
                           text-sm font-semibold text-white
                           bg-blue-600
                           transition-all duration-300
                           disabled:bg-slate-800 disabled:text-slate-500
                           disabled:cursor-not-allowed
                           active:scale-[0.98]
                           shadow-lg shadow-blue-900/30"
              >
                {loading ? (
                  <span className="flex items-center justify-center gap-2">
                    <span className="h-4 w-4 animate-spin rounded-full
                                     border-2 border-current border-t-transparent" />
                    Creating account…
                  </span>
                ) : (
                  'Get started — it\'s free'
                )}
              </button>
            </form>

            {/* Footer link */}
            <div className="mt-6 pt-5 border-t border-white/[0.05]">
              <p className="text-center text-[13px] text-slate-500">
                Already have an account?{' '}
                <Link
                  href="/login"
                  className="font-semibold text-blue-400
                             hover:text-blue-300 transition-colors"
                >
                  Sign in
                </Link>
              </p>
            </div>
          </div>

          {/* ── Feature hints ──────────────────────────────── */}
          <div className="mt-4 w-full grid grid-cols-3 gap-2.5">
            {[
              { icon: '⚡', title: 'Live scraping',     sub: 'LinkedIn · X · YouTube' },
              { icon: '🧠', title: 'LLM clustering',    sub: 'GPT-powered signal detection' },
              { icon: '🔎', title: 'Ask anything',      sub: 'RAG over all trend data' },
            ].map(f => (
              <div
                key={f.title}
                className="feat-card opacity-0
                           rounded-xl border border-white/[0.05]
                           bg-white/[0.02] px-3 py-3
                           backdrop-blur text-center"
              >
                <span className="text-[18px] block mb-1">{f.icon}</span>
                <p className="text-[10px] font-semibold text-slate-300 mb-0.5">{f.title}</p>
                <p className="text-[9px] text-slate-600 leading-tight">{f.sub}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  )
}