import { createContext, useContext, type ReactNode } from 'react'
import { useTable } from './useTable'
import type { Checkin, Goal, Project, Restaurant, Task } from './types'

/** Shared live data, loaded once after login and kept in sync for every page. */
function useAppData() {
  const projects = useTable<Project>('projects')
  const tasks = useTable<Task>('tasks')
  const restaurants = useTable<Restaurant>('restaurants')
  const goals = useTable<Goal>('goals')
  const checkins = useTable<Checkin>('checkins')
  return { projects, tasks, restaurants, goals, checkins }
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
