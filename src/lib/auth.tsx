import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from './supabase'
import type { TeamMember } from './types'

type AuthState = {
  /** 'loading' while we check, 'signed_out', 'not_allowed' (logged in but not on the allowlist), or 'ready'. */
  status: 'loading' | 'signed_out' | 'not_allowed' | 'ready'
  session: Session | null
  me: TeamMember | null
  members: TeamMember[]
  signOut: () => Promise<void>
}

const AuthContext = createContext<AuthState | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [sessionChecked, setSessionChecked] = useState(false)
  const [members, setMembers] = useState<TeamMember[] | null>(null)

  // 1. Track the login session.
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      setSessionChecked(true)
    })
    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => {
      setSession(s)
      setSessionChecked(true)
    })
    return () => sub.subscription.unsubscribe()
  }, [])

  // Remove "?code=..." from the address bar after a magic-link login.
  useEffect(() => {
    if (session && window.location.search.includes('code=')) {
      window.history.replaceState(null, '', window.location.pathname + window.location.hash)
    }
  }, [session])

  // 2. Load the team list. Row Level Security only returns rows if
  //    the logged-in email is on the allowlist.
  const userId = session?.user.id
  useEffect(() => {
    if (!userId) {
      setMembers(null)
      return
    }
    let cancelled = false
    supabase
      .from('team_members')
      .select('email, display_name, timezone')
      .order('created_at')
      .then(({ data, error }) => {
        if (cancelled) return
        if (error) console.error(error)
        setMembers(data ?? [])
      })
    return () => {
      cancelled = true
    }
  }, [userId])

  const email = session?.user.email?.toLowerCase() ?? null
  const me = members?.find((m) => m.email === email) ?? null

  let status: AuthState['status']
  if (!sessionChecked) status = 'loading'
  else if (!session) status = 'signed_out'
  else if (members === null) status = 'loading'
  else if (!me) status = 'not_allowed'
  else status = 'ready'

  const value: AuthState = {
    status,
    session,
    me,
    members: members ?? [],
    signOut: async () => {
      await supabase.auth.signOut()
    },
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>')
  return ctx
}
