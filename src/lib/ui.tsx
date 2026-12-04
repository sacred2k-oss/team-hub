import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import TaskModal, { type TaskDraft } from '../components/TaskModal'
import RestaurantModal, { type RestaurantDraft } from '../components/RestaurantModal'
import CommandPalette from '../components/CommandPalette'
import ShortcutsHelp from '../components/ShortcutsHelp'

type UI = {
  openTask: (t: TaskDraft) => void
  openRestaurant: (r: RestaurantDraft) => void
  openPalette: () => void
  openShortcuts: () => void
}
const Ctx = createContext<UI | null>(null)

/** Lets any page (or the command palette) open the task / restaurant editors. */
export function UIProvider({ children }: { children: ReactNode }) {
  const [task, setTask] = useState<TaskDraft | null>(null)
  const [restaurant, setRestaurant] = useState<RestaurantDraft | null>(null)
  const [palette, setPalette] = useState(false)
  const [help, setHelp] = useState(false)

  const api = useMemo<UI>(
    () => ({
      openTask: setTask,
      openRestaurant: setRestaurant,
      openPalette: () => setPalette(true),
      openShortcuts: () => setHelp(true),
    }),
    [],
  )

  // Keyboard shortcuts
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setPalette((p) => !p)
        return
      }
      const el = e.target as HTMLElement
      const typing = el.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName)
      if (typing || e.metaKey || e.ctrlKey || e.altKey || document.querySelector('[role="dialog"]')) return
      if (e.key === '/') {
        e.preventDefault()
        setPalette(true)
      } else if (e.key === 'n') {
        e.preventDefault()
        setTask({ status: 'todo' })
      } else if (e.key === 'r') {
        e.preventDefault()
        setRestaurant({ stage: 'lead' })
      } else if (e.key === '?') {
        setHelp(true)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  return (
    <Ctx.Provider value={api}>
      {children}
      {task && <TaskModal task={task} onClose={() => setTask(null)} />}
      {restaurant && <RestaurantModal restaurant={restaurant} onClose={() => setRestaurant(null)} />}
      {palette && <CommandPalette onClose={() => setPalette(false)} />}
      {help && <ShortcutsHelp onClose={() => setHelp(false)} />}
    </Ctx.Provider>
  )
}

export function useUI() {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('useUI must be used inside <UIProvider>')
  return ctx
}
