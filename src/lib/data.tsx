import { createContext, useCallback, useContext, useEffect, useRef, type ReactNode } from 'react'
import { useTable } from './useTable'
import { useToast } from './toast'
import { confetti } from './confetti'
import { chime } from './sound'
import type { Activity, ActivityKind, Checkin, Goal, Project, Restaurant, SiteProject, Task, Template } from './types'

/** Shared live data, loaded once after login and kept in sync for every page. */
function useAppData() {
  const projects = useTable<Project>('projects')
  const tasks = useTable<Task>('tasks')
  const restaurants = useTable<Restaurant>('restaurants')
  const goals = useTable<Goal>('goals')
  const checkins = useTable<Checkin>('checkins')
  // These two come from supabase/upgrade-1-features.sql. If it hasn't been
  // run yet, the app keeps working and shows a hint instead.
  const activity = useTable<Activity>('activity', { optional: true })
  const templates = useTable<Template>('templates', { optional: true })
  const sites = useTable<SiteProject>('site_projects', { optional: true })
  const settings = useTable<{ id: string; value: Record<string, unknown>; updated_at: string }>('app_settings', { optional: true })

  /** Add a manual entry to the Campfire log (e.g. "Called the owner"). */
  const log = useCallback(
    (kind: ActivityKind, title: string, extra: { detail?: string; restaurant_id?: string | null } = {}) =>
      activity.insert({ kind, title, detail: extra.detail ?? '', restaurant_id: extra.restaurant_id ?? null }),
    [activity.insert], // eslint-disable-line react-hooks/exhaustive-deps
  )

  useCelebrations(restaurants.rows, restaurants.loading, goals.rows)

  return { projects, tasks, restaurants, goals, checkins, activity, templates, sites, settings, log }
}

/** Confetti + a chime when a restaurant becomes Paying (for either of you, live). */
function useCelebrations(rows: Restaurant[], loading: boolean, goals: Goal[]) {
  const toast = useToast()
  const prev = useRef<Map<string, string> | null>(null)
  useEffect(() => {
    if (loading) return
    const now = new Map(rows.map((r) => [r.id, r.stage]))
    if (prev.current) {
      const newlyPaying = rows.filter((r) => r.stage === 'paying' && prev.current!.get(r.id) !== 'paying')
      if (newlyPaying.length) {
        const count = rows.filter((r) => r.stage === 'paying').length
        const goal = goals.find((g) => g.is_active)
        const reached = goal && count >= goal.target_count && count - newlyPaying.length < goal.target_count
        confetti(reached ? 320 : 160)
        if (reached) setTimeout(() => confetti(220), 600)
        chime('success')
        toast(
          reached
            ? `🏆 GOAL REACHED: ${goal!.title}!`
            : `✓ ${newlyPaying.map((r) => r.name).join(', ')} is now paying! That's ${count}.`,
        )
      }
    }
    prev.current = now
  }, [rows, loading, goals, toast])
}

type AppData = ReturnType<typeof useAppData>
const Ctx = createContext<AppData | null>(null)

export function DataProvider({ children }: { children: ReactNode }) {
  return <Ctx.Provider value={useAppData()}>{children}</Ctx.Provider>
}

export function useData() {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('useData must be used inside <DataProvider>')
  return ctx
}
