/** Today's date as YYYY-MM-DD in the viewer's own time zone. */
export function todayISO(): string {
  const d = new Date()
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

/** "4 Dec" or "4 Dec 2027" (year only if it's not this year). */
export function formatDate(iso: string | null): string {
  if (!iso) return ''
  const [y, m, d] = iso.split('-').map(Number)
  const date = new Date(y, m - 1, d)
  const sameYear = y === new Date().getFullYear()
  return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', ...(sameYear ? {} : { year: 'numeric' }) })
}

export function isOverdue(iso: string | null): boolean {
  return !!iso && iso < todayISO()
}

const pad = (n: number) => String(n).padStart(2, '0')
const toISO = (d: Date) => `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`

/** Today's date (YYYY-MM-DD) in a given time zone. */
export function todayIn(timeZone: string): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date())
}

/** The Monday of the week containing this date. */
export function mondayOf(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number)
  const date = new Date(Date.UTC(y, m - 1, d))
  const dow = (date.getUTCDay() + 6) % 7 // Monday = 0
  date.setUTCDate(date.getUTCDate() - dow)
  return toISO(date)
}

export function addDays(iso: string, days: number): string {
  const [y, m, d] = iso.split('-').map(Number)
  const date = new Date(Date.UTC(y, m - 1, d + days))
  return toISO(date)
}

/** "1 – 7 Dec 2026" */
export function formatWeek(monday: string): string {
  const sunday = addDays(monday, 6)
  const f = (iso: string, opts: Intl.DateTimeFormatOptions) => {
    const [y, m, d] = iso.split('-').map(Number)
    return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en-GB', { timeZone: 'UTC', ...opts })
  }
  const sameMonth = monday.slice(0, 7) === sunday.slice(0, 7)
  return `${f(monday, sameMonth ? { day: 'numeric' } : { day: 'numeric', month: 'short' })} – ${f(sunday, { day: 'numeric', month: 'short', year: 'numeric' })}`
}

/** ISO week number (1–53). */
export function weekNumber(monday: string): number {
  const [y, m, d] = monday.split('-').map(Number)
  const thursday = new Date(Date.UTC(y, m - 1, d + 3))
  const yearStart = Date.UTC(thursday.getUTCFullYear(), 0, 1)
  return Math.ceil(((thursday.getTime() - yearStart) / 86_400_000 + 1) / 7)
}
