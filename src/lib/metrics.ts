import { addDays, formatWeek, mondayOf, todayISO, todayIn, weekNumber } from './dates'
import { formatEUR } from './money'
import { STAGE_ODDS, type Activity, type Restaurant, type Task, type TeamMember } from './types'

export function monthKey(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}
export function monthLabel(key: string) {
  const [y, m] = key.split('-').map(Number)
  return new Date(y, m - 1, 1).toLocaleDateString('en-GB', { month: 'short' })
}

/** MRR at the end of each month (last 12), from paying restaurants' start dates. */
export function mrrHistory(paying: Restaurant[]) {
  const today = new Date()
  const starts = paying.map((r) => r.start_date ?? todayISO()).sort()
  const first = starts[0] ? new Date(starts[0]) : today
  const from = new Date(Math.min(first.getTime(), new Date(today.getFullYear(), today.getMonth() - 5, 1).getTime()))
  const months: { key: string; mrr: number; count: number }[] = []
  for (let d = new Date(from.getFullYear(), from.getMonth(), 1); d <= today; d = new Date(d.getFullYear(), d.getMonth() + 1, 1)) {
    const end = monthKey(d) + '-31'
    const live = paying.filter((r) => (r.start_date ?? todayISO()) <= end)
    months.push({ key: monthKey(d), mrr: live.reduce((s, r) => s + Number(r.monthly_price), 0), count: live.length })
  }
  return months.slice(-12)
}

/** All the headline numbers, computed in one place so every page agrees. */
export function headline(restaurants: Restaurant[], tasks: Task[]) {
  const paying = restaurants.filter((r) => r.stage === 'paying')
  const open = restaurants.filter((r) => r.stage !== 'paying' && r.stage !== 'lost')
  const lost = restaurants.filter((r) => r.stage === 'lost')
  const mrr = paying.reduce((s, r) => s + Number(r.monthly_price), 0)
  const weighted = Math.round(open.reduce((s, r) => s + Number(r.monthly_price) * STAGE_ODDS[r.stage], 0))
  const history = mrrHistory(paying)
  const lastMonth = history.length > 1 ? history[history.length - 2].mrr : 0
  const openTasks = tasks.filter((t) => t.status !== 'done')
  const today = todayISO()
  return {
    paying,
    open,
    mrr,
    arr: mrr * 12,
    mrrDelta: mrr - lastMonth,
    weighted,
    forecast: mrr + weighted,
    history,
    winRate: paying.length + lost.length ? Math.round((paying.length / (paying.length + lost.length)) * 100) : null,
    avgPrice: paying.length ? Math.round(mrr / paying.length) : 0,
    openTasks,
    overdue: openTasks.filter((t) => t.due_date && t.due_date < today),
    dueToday: openTasks.filter((t) => t.due_date === today),
  }
}

/** What each person did since Monday (their own week). */
export function weekStats(member: TeamMember, monday: string, tasks: Task[], restaurants: Restaurant[], activity: Activity[]) {
  const since = monday
  const mine = activity.filter((a) => a.actor === member.email && a.created_at.slice(0, 10) >= since)
  return {
    done: tasks.filter((t) => t.status === 'done' && t.assignee === member.email && t.updated_at.slice(0, 10) >= since).length,
    contacts: mine.filter((a) => ['call', 'visit', 'email'].includes(a.kind)).length,
    leads: restaurants.filter((r) => r.created_by === member.email && r.created_at.slice(0, 10) >= since).length,
  }
}

/** A plain-text weekly summary to paste into WhatsApp / Notes. */
export function weeklyReport(opts: {
  agency: string
  me: TeamMember
  members: TeamMember[]
  restaurants: Restaurant[]
  tasks: Task[]
  activity: Activity[]
}) {
  const { agency, me, members, restaurants, tasks, activity } = opts
  const monday = mondayOf(todayIn(me.timezone))
  const h = headline(restaurants, tasks)
  const won = restaurants.filter((r) => r.stage === 'paying' && r.start_date && r.start_date >= monday)
  const newLeads = restaurants.filter((r) => r.created_at.slice(0, 10) >= monday)
  const in7 = addDays(todayISO(), 7)
  const followUps = restaurants.filter((r) => r.stage !== 'lost' && r.next_step_date && r.next_step_date <= in7)
  const sign = h.mrrDelta > 0 ? '+' : ''
  const lines = [
    `${agency.toUpperCase()} · WEEK ${weekNumber(monday)} (${formatWeek(monday)})`,
    '',
    `MRR ${formatEUR(h.mrr)}${h.mrrDelta ? ` (${sign}${formatEUR(h.mrrDelta)} vs last month)` : ''} · ${h.paying.length} paying`,
    `Pipeline ${h.open.length} open · weighted ${formatEUR(h.weighted)} · forecast ${formatEUR(h.forecast)}`,
    `This week: ${newLeads.length} new lead${newLeads.length === 1 ? '' : 's'}, ${won.length} won${won.length ? ` (${won.map((r) => r.name).join(', ')})` : ''}`,
    '',
    ...members.map((m) => {
      const s = weekStats(m, monday, tasks, restaurants, activity)
      return `• ${m.display_name.split(' ')[0]}: ${s.done} tasks done, ${s.contacts} contacts, ${s.leads} leads added`
    }),
    '',
    `Open tasks ${h.openTasks.length} · overdue ${h.overdue.length}`,
    `Follow-ups in the next 7 days: ${followUps.length}`,
  ]
  return lines.join('\n')
}

/** Days since a timestamp. */
export const daysSince = (iso: string) => Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000)
