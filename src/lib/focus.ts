import { useEffect, useState, useSyncExternalStore } from 'react'

/**
 * Focus timer (25 min work / 5 min break). Kept in localStorage so it keeps
 * running when you switch pages or reload.
 */
export type Focus = { mode: 'idle' | 'focus' | 'break'; endsAt: number; minutes: number; sessionsToday: number; day: string }

const KEY = 'batcave-focus'
const today = () => new Date().toDateString()
const IDLE: Focus = { mode: 'idle', endsAt: 0, minutes: 25, sessionsToday: 0, day: today() }

function read(): Focus {
  try {
    const f = { ...IDLE, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') } as Focus
    return f.day === today() ? f : { ...f, sessionsToday: 0, day: today() }
  } catch {
    return IDLE
  }
}
let state = read()
const listeners = new Set<() => void>()
function set(next: Focus) {
  state = next
  try {
    localStorage.setItem(KEY, JSON.stringify(next))
  } catch {
    /* ignore */
  }
  listeners.forEach((l) => l())
}

export const startFocus = (minutes = 25) => set({ ...state, mode: 'focus', minutes, endsAt: Date.now() + minutes * 60_000 })
export const startBreak = (minutes = 5) => set({ ...state, mode: 'break', minutes, endsAt: Date.now() + minutes * 60_000 })
export const stopFocus = () => set({ ...state, mode: 'idle', endsAt: 0 })
export const toggleFocus = () => (state.mode === 'idle' ? startFocus() : stopFocus())
/** Called when the timer runs out. Returns what just finished. */
export function finishFocus() {
  const was = state.mode
  if (was === 'focus') set({ ...state, mode: 'idle', endsAt: 0, sessionsToday: state.sessionsToday + 1 })
  else set({ ...state, mode: 'idle', endsAt: 0 })
  return was
}

export function useFocus() {
  const f = useSyncExternalStore(
    (cb) => {
      listeners.add(cb)
      return () => listeners.delete(cb)
    },
    () => state,
  )
  const [, tick] = useState(0)
  useEffect(() => {
    if (f.mode === 'idle') return
    const t = setInterval(() => tick((n) => n + 1), 1000)
    return () => clearInterval(t)
  }, [f.mode])
  const left = Math.max(0, f.endsAt - Date.now())
  return { ...f, left }
}

export const mmss = (ms: number) => {
  const s = Math.ceil(ms / 1000)
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`
}
