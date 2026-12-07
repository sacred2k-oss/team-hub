import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { useLocation } from 'react-router-dom'
import type { RealtimeChannel } from '@supabase/supabase-js'
import { supabase } from './supabase'
import { useAuth } from './auth'
import { useToast } from './toast'
import { chime } from './sound'

export type Online = { email: string; page: string; since: string }

type PresenceState = {
  /** Team members who have the app open right now (not including me). */
  online: Online[]
  isOnline: (email: string) => boolean
  wave: (email: string) => void
}

const Ctx = createContext<PresenceState>({ online: [], isOnline: () => false, wave: () => {} })

const PAGE_NAMES: Record<string, string> = {
  '/': 'Base',
  '/agenda': 'Agenda',
  '/tasks': 'Tasks',
  '/projects': 'Projects',
  '/pipeline': 'Pipeline',
  '/money': 'Revenue',
  '/clients': 'Clients',
  '/pitch': 'Client pitch',
  '/kit': 'Pitch kit',
  '/log': 'Activity',
  '/checkin': 'Check-in',
  '/studio': 'Website studio',
  '/quote': 'Offers',
  '/notes': 'Notes',
}
export const pageName = (path: string) => PAGE_NAMES[path] ?? 'the cave'

/** Live "who's online" using a private Supabase Realtime channel. */
export function PresenceProvider({ children }: { children: ReactNode }) {
  const { me, members } = useAuth()
  const toast = useToast()
  const { pathname } = useLocation()
  const [online, setOnline] = useState<Online[]>([])
  const chRef = useRef<RealtimeChannel | null>(null)
  const pageRef = useRef(pathname)
  pageRef.current = pathname
  const since = useRef(new Date().toISOString())
  const membersRef = useRef(members)
  membersRef.current = members

  useEffect(() => {
    if (!me) return
    const ch = supabase.channel('bat-cave', {
      config: { private: true, presence: { key: me.email }, broadcast: { self: false } },
    })
    chRef.current = ch
    ch.on('presence', { event: 'sync' }, () => {
      const state = ch.presenceState<Online>()
      const list: Online[] = []
      for (const [email, metas] of Object.entries(state)) {
        if (email === me.email || !metas.length) continue
        const latest = metas[metas.length - 1]
        list.push({ email, page: latest.page, since: latest.since })
      }
      setOnline(list)
    })
      .on('broadcast', { event: 'wave' }, ({ payload }) => {
        if (payload?.to !== me.email) return
        const from = membersRef.current.find((m) => m.email === payload.from)
        toast(`👋 ${from?.display_name.split(' ')[0] ?? 'Your partner'} waved at you`)
        chime('wave')
      })
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') void ch.track({ email: me.email, page: pageRef.current, since: since.current })
      })
    return () => {
      chRef.current = null
      void supabase.removeChannel(ch)
    }
  }, [me, toast])

  // Tell the other person which page I'm on.
  useEffect(() => {
    if (me && chRef.current) void chRef.current.track({ email: me.email, page: pathname, since: since.current })
  }, [pathname, me])

  const wave = useCallback(
    (email: string) => {
      if (!me || !chRef.current) return
      void chRef.current.send({ type: 'broadcast', event: 'wave', payload: { from: me.email, to: email } })
      chime('click')
      toast('👋 Wave sent')
    },
    [me, toast],
  )

  const isOnline = useCallback((email: string) => online.some((o) => o.email === email), [online])

  return <Ctx.Provider value={{ online, isOnline, wave }}>{children}</Ctx.Provider>
}

export const usePresence = () => useContext(Ctx)
