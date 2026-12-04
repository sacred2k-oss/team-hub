import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import { useData } from '../lib/data'
import { formatDate, isOverdue, mondayOf, todayIn, todayISO } from '../lib/dates'
import { formatEUR } from '../lib/money'
import { cityOf, formatDay, formatDuration, formatTime, isAwake, overlapWindows, partsIn } from '../lib/time'
import { STAGES, type Goal, type TeamMember } from '../lib/types'
import { AWAKE_FROM, AWAKE_TO } from '../config'
import { PageHeader } from '../components/ui'
import Verse from '../components/Verse'
import { CalendarIcon } from '../components/icons'
import Avatar from '../components/Avatar'
import Modal from '../components/Modal'
import ActivityList from '../components/ActivityList'
import { useUI } from '../lib/ui'
import { usePresence } from '../lib/presence'
import { streak } from '../lib/streak'
import { STAGE_ODDS } from '../lib/types'

/** Re-renders every `ms` so clocks stay current. */
function useNow(ms = 15_000) {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), ms)
    return () => clearInterval(t)
  }, [ms])
  return now
}

function addDaysISO(days: number) {
  const d = new Date()
  d.setDate(d.getDate() + days)
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

export default function Dashboard() {
  const { me, members } = useAuth()
  const { tasks, restaurants, goals, checkins, activity } = useData()
  const ui = useUI()
  const { isOnline, wave } = usePresence()
  const now = useNow()
  const partner = members.find((m) => m.email !== me?.email)
  const teamStreak = me ? streak(checkins.rows, members.map((m) => m.email), me.timezone) : 0
  const recent = [...activity.rows].sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 7)

  const hour = me ? partsIn(now, me.timezone).hour : now.getHours()
  const greeting = hour < 5 ? 'Still up' : hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'

  // ---- Numbers ----
  const paying = restaurants.rows.filter((r) => r.stage === 'paying')
  const mrr = paying.reduce((s, r) => s + Number(r.monthly_price), 0)
  const openTasks = tasks.rows.filter((t) => t.status !== 'done')
  const overdue = openTasks.filter((t) => isOverdue(t.due_date))
  const forecast = mrr + Math.round(restaurants.rows.reduce((s, r) => s + (r.stage === 'paying' ? 0 : Number(r.monthly_price) * STAGE_ODDS[r.stage]), 0))
  const openBy = (email: string) => openTasks.filter((t) => t.assignee === email).length

  // ---- Coming up (next 7 days + anything late) ----
  const in7 = addDaysISO(7)
  const followUps = restaurants.rows
    .filter((r) => r.stage !== 'lost' && r.next_step_date && r.next_step_date <= in7)
    .sort((a, b) => a.next_step_date!.localeCompare(b.next_step_date!))
  const myTasksSoon = openTasks
    .filter((t) => t.assignee === me?.email && t.due_date && t.due_date <= in7)
    .sort((a, b) => a.due_date!.localeCompare(b.due_date!))

  const goal = goals.rows.filter((g) => g.is_active).sort((a, b) => a.created_at.localeCompare(b.created_at))[0]

  return (
    <>
      <PageHeader title={`${greeting}, ${me?.display_name.split(' ')[0] ?? ''}`} subtitle={me ? formatDay(now, me.timezone) : undefined} />
      <div className="-mt-2 mb-4"><Verse compact /></div>

      <div className="mb-5 flex flex-wrap items-center gap-2">
        <button className="btn-primary py-2" onClick={() => ui.openTask({ status: 'todo', assignee: me?.email })}>+ Task</button>
        <button className="btn-ghost border border-zinc-800 py-2" onClick={() => ui.openRestaurant({ stage: 'lead' })}>+ Restaurant</button>
        <button className="btn-ghost border border-zinc-800 py-2" onClick={ui.openPalette}>
          Search <kbd className="hidden rounded border border-zinc-700 px-1 text-[10px] text-zinc-500 sm:inline">⌘K</kbd>
        </button>
        {partner && (
          <button className="btn-ghost border border-zinc-800 py-2" onClick={() => wave(partner.email)}>
            👋 Wave at {partner.display_name.split(' ')[0]}
            <span className={`h-2 w-2 rounded-full ${isOnline(partner.email) ? 'bg-emerald-400' : 'bg-zinc-600'}`} />
          </button>
        )}
        <span className={`chip ml-auto px-3 py-1.5 text-sm ${teamStreak ? 'bg-indigo-500/15 text-indigo-200' : 'bg-zinc-800 text-zinc-400'}`} title="Weeks in a row you both wrote the check-in">
          🔥 {teamStreak}-week streak
        </span>
      </div>

      <div className="space-y-4">
        <CheckinNudge
          wrote={!!me && checkins.rows.some((c) => c.member_email === me.email && c.week_start === mondayOf(todayIn(me.timezone)))}
          partnerWrote={members.filter((m) => m.email !== me?.email).map((m) => ({
            name: m.display_name.split(' ')[0],
            done: checkins.rows.some((c) => c.member_email === m.email && c.week_start === mondayOf(todayIn(me?.timezone ?? m.timezone))),
          }))}
          loading={checkins.loading}
        />
        <Clocks members={members} now={now} />

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Stat label="Paying restaurants" value={String(paying.length)} to="/pipeline" />
          <Stat label="MRR" value={formatEUR(mrr)} hint={`forecast ${formatEUR(forecast)}`} to="/money" accent="text-emerald-300" />
          <Stat label="Overdue tasks" value={String(overdue.length)} to="/tasks" accent={overdue.length ? 'text-red-300' : undefined} />
          <Link to="/tasks" className="card block transition hover:border-zinc-700">
            <div className="text-xs text-zinc-400">Open tasks</div>
            <ul className="mt-2 space-y-1.5">
              {members.map((m) => (
                <li key={m.email} className="flex items-center justify-between gap-2 text-sm">
                  <span className="flex min-w-0 items-center gap-2">
                    <Avatar email={m.email} />
                    <span className="truncate">{m.display_name.split(' ')[0]}</span>
                  </span>
                  <span className="text-lg font-semibold tabular-nums">{openBy(m.email)}</span>
                </li>
              ))}
            </ul>
          </Link>
        </div>

        <GoalCard goal={goal} current={paying.length} />

        <div className="grid gap-4 md:grid-cols-2">
          <ListCard title="Restaurant follow-ups" empty="No follow-ups in the next 7 days." to="/pipeline">
            {followUps.slice(0, 8).map((r) => {
              const late = r.next_step_date! < todayISO()
              const s = STAGES.find((x) => x.id === r.stage)!
              return (
                <li key={r.id} className="flex items-start gap-3 py-2">
                  <DateChip iso={r.next_step_date!} late={late} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-sm font-medium">{r.name}</span>
                      <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${s.dot}`} title={s.label} />
                    </div>
                    <div className="truncate text-xs text-zinc-400">{r.next_step || s.label}</div>
                  </div>
                </li>
              )
            })}
          </ListCard>
          <ListCard title="My tasks due soon" empty="Nothing due in the next 7 days." to="/tasks">
            {myTasksSoon.slice(0, 8).map((t) => (
              <li key={t.id} className="flex items-center gap-3 py-2">
                <DateChip iso={t.due_date!} late={t.due_date! < todayISO()} />
                <span className="truncate text-sm">{t.title}</span>
              </li>
            ))}
          </ListCard>
        </div>

        {!activity.missing && (
          <section className="card">
            <div className="mb-1 flex items-center justify-between">
              <h2 className="font-medium">🔥 Around the fire</h2>
              <Link to="/log" className="text-xs text-zinc-400 hover:text-zinc-200">Campfire log →</Link>
            </div>
            {recent.length ? <ActivityList items={recent} compact /> : <p className="py-3 text-sm text-zinc-500">Quiet so far. Things you both do show up here live.</p>}
          </section>
        )}
      </div>
    </>
  )
}

// ---------------------------------------------------------------------------

function CheckinNudge({ wrote, partnerWrote, loading }: { wrote: boolean; partnerWrote: { name: string; done: boolean }[]; loading: boolean }) {
  if (loading || wrote) {
    const fresh = partnerWrote.filter((p) => p.done)
    if (loading || !fresh.length) return null
    return (
      <Link to="/checkin" className="card flex items-center justify-between gap-3 border-zinc-800 py-3 text-sm transition hover:border-zinc-700">
        <span className="text-zinc-300">{fresh.map((p) => p.name).join(' & ')} posted this week's check-in.</span>
        <span className="shrink-0 text-indigo-300">Read →</span>
      </Link>
    )
  }
  return (
    <Link to="/checkin" className="card flex items-center justify-between gap-3 border-indigo-500/40 bg-indigo-500/10 py-3 text-sm transition hover:border-indigo-400">
      <span>You haven't written this week's check-in yet.</span>
      <span className="shrink-0 font-medium text-indigo-300">Write it →</span>
    </Link>
  )
}

function Clocks({ members, now }: { members: TeamMember[]; now: Date }) {
  const zones = members.map((m) => m.timezone)
  const windows = useMemo(() => overlapWindows(zones, now), [zones.join(), Math.floor(now.getTime() / 60000)]) // eslint-disable-line react-hooks/exhaustive-deps
  const first = windows[0]
  const bothAwakeNow = !!first && first.start.getTime() <= now.getTime()

  let status: ReactNode
  if (!first) status = <span className="text-zinc-400">No hours when you're both awake ({String(AWAKE_FROM).padStart(2, '0')}:00–{AWAKE_TO}:00).</span>
  else if (bothAwakeNow) status = <span className="text-emerald-300">You're both awake now · {formatDuration(first.end.getTime() - now.getTime())} left</span>
  else status = <span className="text-zinc-300">Both awake in {formatDuration(first.start.getTime() - now.getTime())}</span>

  return (
    <section className="card">
      <div className="grid grid-cols-2 gap-3">
        {members.map((m) => {
          const awake = isAwake(now, m.timezone)
          return (
            <div key={m.email} className="min-w-0">
              <div className="flex items-center gap-1.5 text-xs text-zinc-400">
                <span className={`h-1.5 w-1.5 rounded-full ${awake ? 'bg-emerald-400' : 'bg-zinc-600'}`} />
                <span className="truncate">{cityOf(m.timezone)} · {m.display_name.split(' ')[0]}</span>
              </div>
              <div className="mt-1 text-3xl font-semibold tabular-nums tracking-tight sm:text-4xl">{formatTime(now, m.timezone)}</div>
              <div className="text-xs text-zinc-500">{formatDay(now, m.timezone)}</div>
            </div>
          )
        })}
      </div>

      <div className="mt-4 border-t border-zinc-800 pt-3">
        <div className="mb-2 text-sm">{status}</div>
        {first && (
          <p className="mb-3 text-xs text-zinc-400">
            Both awake:{' '}
            {members.map((m, i) => (
              <span key={m.email}>
                {i > 0 && ' · '}
                <span className="text-zinc-200">
                  {formatTime(first.start, m.timezone)}–{formatTime(first.end, m.timezone)}
                </span>{' '}
                {cityOf(m.timezone)}
              </span>
            ))}
          </p>
        )}
        <div className="space-y-1.5">
          {members.map((m) => (
            <DayBar key={m.email} member={m} zones={zones} now={now} />
          ))}
        </div>
        <div className="mt-1 flex justify-between pl-16 text-[10px] text-zinc-600">
          <span>0h</span>
          <span>6h</span>
          <span>12h</span>
          <span>18h</span>
          <span>24h</span>
        </div>
      </div>
    </section>
  )
}

/** A 24-hour bar in this person's own local time: grey = awake, green = both awake, line = now. */
function DayBar({ member, zones, now }: { member: TeamMember; zones: string[]; now: Date }) {
  const { hour, minute } = partsIn(now, member.timezone)
  const nowH = hour + minute / 60
  const slots = useMemo(
    () =>
      Array.from({ length: 96 }, (_, i) => {
        const h = i / 4
        const at = new Date(now.getTime() + (((h - nowH + 24) % 24) * 3600 * 1000))
        const mine = isAwake(at, member.timezone)
        return mine && zones.every((z) => isAwake(at, z)) ? 2 : mine ? 1 : 0
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [member.timezone, zones.join(), Math.floor(now.getTime() / 900000)],
  )
  return (
    <div className="flex items-center gap-2">
      <span className="w-14 shrink-0 truncate text-[11px] text-zinc-500">{cityOf(member.timezone)}</span>
      <div className="relative flex h-3 flex-1 overflow-hidden rounded-full bg-zinc-800/60">
        {slots.map((s, i) => (
          <div key={i} className={`h-full flex-1 ${s === 2 ? 'bg-emerald-500/80' : s === 1 ? 'bg-zinc-600' : ''}`} />
        ))}
        <div className="absolute inset-y-0 w-0.5 bg-white" style={{ left: `${(nowH / 24) * 100}%` }} />
      </div>
    </div>
  )
}

function Stat({ label, value, hint, to, accent }: { label: string; value: string; hint?: string; to: string; accent?: string }) {
  return (
    <Link to={to} className="card block transition hover:border-zinc-700">
      <div className="text-xs text-zinc-400">{label}</div>
      <div className={`mt-1 text-2xl font-semibold tabular-nums sm:text-3xl ${accent ?? ''}`}>{value}</div>
      {hint && <div className="mt-0.5 text-[11px] text-zinc-500">{hint}</div>}
    </Link>
  )
}

function DateChip({ iso, late }: { iso: string; late: boolean }) {
  return (
    <span className={`chip w-[4.75rem] shrink-0 justify-center ${late ? 'bg-red-500/15 text-red-300' : 'bg-zinc-800 text-zinc-400'}`}>
      <CalendarIcon className="h-3 w-3" />
      {formatDate(iso)}
    </span>
  )
}

function ListCard({ title, empty, to, children }: { title: string; empty: string; to: string; children: ReactNode[] }) {
  return (
    <section className="card">
      <div className="mb-1 flex items-center justify-between">
        <h2 className="font-medium">{title}</h2>
        <Link to={to} className="text-xs text-zinc-400 hover:text-zinc-200">
          Open →
        </Link>
      </div>
      {children.length ? <ul className="divide-y divide-zinc-800/70">{children}</ul> : <p className="py-3 text-sm text-zinc-500">{empty}</p>}
    </section>
  )
}

// ---------------------------------------------------------------------------

function GoalCard({ goal, current }: { goal: Goal | undefined; current: number }) {
  const [editing, setEditing] = useState(false)

  if (!goal) {
    return (
      <section className="card flex items-center justify-between gap-3">
        <span className="text-sm text-zinc-400">No goal set.</span>
        <button className="btn-primary" onClick={() => setEditing(true)}>Set a goal</button>
        {editing && <GoalModal onClose={() => setEditing(false)} />}
      </section>
    )
  }

  const pct = Math.min(100, Math.round((current / goal.target_count) * 100))
  const reached = current >= goal.target_count
  let daysLeft: number | null = null
  if (goal.deadline) {
    const [y, m, d] = goal.deadline.split('-').map(Number)
    const end = new Date(y, m - 1, d)
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    daysLeft = Math.round((end.getTime() - today.getTime()) / 86_400_000)
  }

  return (
    <section className="card">
      <div className="mb-3 flex items-start justify-between gap-3">
        <div>
          <div className="text-xs uppercase tracking-wide text-zinc-500">Goal</div>
          <h2 className="mt-0.5 font-semibold">{goal.title}</h2>
        </div>
        <button className="btn-ghost shrink-0 px-3 py-1.5" onClick={() => setEditing(true)}>Edit</button>
      </div>
      <div className="h-3 overflow-hidden rounded-full bg-zinc-800" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
        <div className={`h-full rounded-full transition-all ${reached ? 'bg-emerald-400' : 'bg-indigo-500'}`} style={{ width: `${Math.max(pct, 2)}%` }} />
      </div>
      <div className="mt-2 flex justify-between text-sm">
        <span>
          <span className="font-semibold">{current}</span>
          <span className="text-zinc-400"> / {goal.target_count} paying restaurants{reached ? ' 🎉' : ''}</span>
        </span>
        {daysLeft !== null && (
          <span className={daysLeft < 0 && !reached ? 'text-red-300' : 'text-zinc-400'}>
            {daysLeft > 0 ? `${daysLeft} days left` : daysLeft === 0 ? 'Due today' : `${-daysLeft} days past deadline`}
          </span>
        )}
      </div>
      {editing && <GoalModal goal={goal} onClose={() => setEditing(false)} />}
    </section>
  )
}

function GoalModal({ goal, onClose }: { goal?: Goal; onClose: () => void }) {
  const { goals } = useData()
  const [title, setTitle] = useState(goal?.title ?? '')
  const [target, setTarget] = useState(String(goal?.target_count ?? 3))
  const [deadline, setDeadline] = useState(goal?.deadline ?? '')
  const [saving, setSaving] = useState(false)

  async function save(e: FormEvent) {
    e.preventDefault()
    const n = Math.max(1, Math.round(Number(target)) || 1)
    setSaving(true)
    const values = { title: title.trim() || `${n} paying restaurants`, target_count: n, deadline: deadline || null }
    const ok = goal ? await goals.update(goal.id, values) : !!(await goals.insert({ ...values, is_active: true }))
    setSaving(false)
    if (ok) onClose()
  }

  return (
    <Modal
      title={goal ? 'Edit goal' : 'New goal'}
      onClose={onClose}
      footer={
        <>
          <div className="flex-1" />
          <button type="button" className="btn-ghost" onClick={onClose}>Cancel</button>
          <button type="submit" form="goal-form" className="btn-primary" disabled={saving}>{saving ? 'Saving…' : 'Save'}</button>
        </>
      }
    >
      <form id="goal-form" onSubmit={save} className="space-y-4">
        <div>
          <label className="label" htmlFor="g-title">Goal</label>
          <input id="g-title" className="input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="3 paying restaurants by 31 Jan 2027" />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label" htmlFor="g-target">Paying restaurants</label>
            <input id="g-target" inputMode="numeric" className="input" value={target} onChange={(e) => setTarget(e.target.value)} />
          </div>
          <div>
            <label className="label" htmlFor="g-deadline">Deadline</label>
            <input id="g-deadline" type="date" className="input" value={deadline} onChange={(e) => setDeadline(e.target.value)} />
          </div>
        </div>
        <p className="text-xs text-zinc-500">Progress counts restaurants in the "Paying" stage.</p>
      </form>
    </Modal>
  )
}
