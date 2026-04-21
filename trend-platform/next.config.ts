import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import type { NextConfig } from 'next'

const trendPlatformDir = path.dirname(fileURLToPath(import.meta.url))
const repoEnvPath = path.join(trendPlatformDir, '..', '.env')

function applyRootEnvFile(filePath: string) {
  if (!fs.existsSync(filePath)) return
  const text = fs.readFileSync(filePath, 'utf8')
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim()
    if (!line || line.startsWith('#')) continue
    const eq = line.indexOf('=')
    if (eq === -1) continue
    const key = line.slice(0, eq).trim()
    if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(key)) continue
    let val = line.slice(eq + 1).trim()
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1)
    }
    process.env[key] = val
  }
}

applyRootEnvFile(repoEnvPath)

const nextPublicUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? ''
const nextPublicKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? ''

const nextConfig: NextConfig = {
  env: {
    NEXT_PUBLIC_SUPABASE_URL: nextPublicUrl,
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: nextPublicKey,
  },
  turbopack: {
    root: trendPlatformDir,
  },
}

export default nextConfig
