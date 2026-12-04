import { useSyncExternalStore } from 'react'

/** Small per-device settings saved in the browser (sound on/off etc.). */
type Prefs = { sound: boolean; ambient: boolean }
const KEY = 'batcave-prefs'
const DEFAULTS: Prefs = { sound: true, ambient: false }

function read(): Prefs {
  try {
    return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) || '{}') }
  } catch {
    return DEFAULTS
  }
}

let current = read()
const listeners = new Set<() => void>()

export function getPrefs() {
  return current
}

export function setPref<K extends keyof Prefs>(key: K, value: Prefs[K]) {
  current = { ...current, [key]: value }
  try {
    localStorage.setItem(KEY, JSON.stringify(current))
  } catch {
    /* private mode: keep it in memory only */
  }
  listeners.forEach((l) => l())
}

export function usePrefs() {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => current,
  )
}
