import { createClient } from '@supabase/supabase-js'

const rawUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim()
// Keep only "https://xxxx.supabase.co", even if a longer address
// (like ".../rest/v1/") was pasted into the setting by mistake.
const url = rawUrl ? (() => { try { return new URL(rawUrl).origin } catch { return rawUrl } })() : undefined
const anonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim()

/** True when the build was made without the Supabase settings. */
export const isConfigured = Boolean(url && anonKey)

export const supabase = createClient(
  url || 'https://not-configured.supabase.co',
  anonKey || 'not-configured',
  {
    auth: {
      // PKCE puts the login code in "?code=..." instead of the "#" part
      // of the URL, so it doesn't clash with HashRouter.
      flowType: 'pkce',
      detectSessionInUrl: true,
      persistSession: true,
      autoRefreshToken: true,
    },
  },
)
