import { AWAKE_FROM, AWAKE_TO } from '../config'

/** Hour + minute of a moment, as seen in a given time zone. */
export function partsIn(date: Date, timeZone: string) {
  const p = new Intl.DateTimeFormat('en-GB', { timeZone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(date)
  const get = (t: string) => Number(p.find((x) => x.type === t)?.value ?? 0)
  return { hour: get('hour'), minute: get('minute') }
}

export const formatTime = (date: Date, timeZone: string) =>
  new Intl.DateTimeFormat('en-GB', { timeZone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(date)

export const formatDay = (date: Date, timeZone: string) =>
  new Intl.DateTimeFormat('en-GB', { timeZone, weekday: 'short', day: 'numeric', month: 'short' }).format(date)

/** "Asia/Jakarta" → "Jakarta" */
export const cityOf = (timeZone: string) => timeZone.split('/').pop()!.replace(/_/g, ' ')

export function isAwake(date: Date, timeZone: string) {
  const { hour, minute } = partsIn(date, timeZone)
  const h = hour + minute / 60
  return AWAKE_FROM <= AWAKE_TO ? h >= AWAKE_FROM && h < AWAKE_TO : h >= AWAKE_FROM || h < AWAKE_TO
}

const SLOT = 15 * 60 * 1000 // 15 minutes

/**
 * Looks at the next 24 hours in 15-minute steps and returns the time
 * windows when everyone is awake.
 */
export function overlapWindows(timeZones: string[], from = new Date()) {
  const start = Math.floor(from.getTime() / SLOT) * SLOT
  const windows: { start: Date; end: Date }[] = []
  let open: number | null = null
  for (let t = start; t <= start + 24 * 3600 * 1000; t += SLOT) {
    const all = timeZones.every((tz) => isAwake(new Date(t), tz))
    if (all && open === null) open = t
    if (!all && open !== null) {
      windows.push({ start: new Date(open), end: new Date(t) })
      open = null
    }
  }
  if (open !== null) windows.push({ start: new Date(open), end: new Date(start + 24 * 3600 * 1000) })
  return windows
}

/** "2h 15m" */
export function formatDuration(ms: number) {
  const mins = Math.max(0, Math.round(ms / 60000))
  const h = Math.floor(mins / 60)
  const m = mins % 60
  return h ? (m ? `${h}h ${m}m` : `${h}h`) : `${m}m`
}
