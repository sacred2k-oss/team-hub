import { useMemo, useState } from 'react'
import { useAuth } from '../lib/auth'
import { useData } from '../lib/data'
import { useUI } from '../lib/ui'
import { addDays, todayIn } from '../lib/dates'
import { chime } from '../lib/sound'
import { PRIORITIES, STAGES, type Restaurant, type Task } from '../lib/types'
import { PageHeader } from '../components/ui'
import Avatar from '../components/Avatar'
import { CheckIcon, PlusIcon } from '../components/icons'

type Item =
  | { type: 'task'; date: string; task: Task }
  | { type: 'follow'; date: string; r: Restaurant }

function dayTitle(iso: string, today: string) {
  if (iso === today) return 'Today'
  if (iso === addDays(today, 1)) return 'Tomorrow'
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, m - 1, d).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'short' })
}

/** Everything with a date in the next 2 weeks, plus anything late. */
export default function Agenda() {
  const { me } = useAuth()
  const { tasks, restaurants } = useData()
  const ui = useUI()
  const [mine, setMine] = useState(false)
  const today = todayIn(me?.timezone ?? Intl.DateTimeFormat().resolvedOptions().timeZone)
  const until = addDays(today, 14)

  const items = useMemo(() => {
    const list: Item[] = [
      ...tasks.rows
        .filter((t) => t.status !== 'done' && t.due_date && t.due_date <= until && (!mine || t.assignee === me?.email))
        .map((t) => ({ type: 'task' as const, date: t.due_date!, task: t })),
      ...restaurants.rows
        .filter((r) => r.stage !== 'lost' && r.next_step_date && r.next_step_date <= until)
        .map((r) => ({ type: 'follow' as const, date: r.next_step_date!, r })),
    ]
    return list.sort((a, b) => a.date.localeCompare(b.date))
  }, [tasks.rows, restaurants.rows, until, mine, me])

  const late = items.filter((i) => i.date < today)
  const upcoming = items.filter((i) => i.date >= today)
  const days = [...new Set([today, ...upcoming.map((i) => i.date)])].sort()

  // A tiny 14-day strip showing how busy each day is.
  const strip = Array.from({ length: 14 }, (_, i) => addDays(today, i))

  return (
    <>
      <PageHeader
        title="Agenda"
        subtitle="Tasks and restaurant follow-ups for the next two weeks."
        actions={
          <div className="flex gap-2">
            <button className={`btn ${mine ? 'bg-indigo-500/20 text-indigo-200' : 'btn-ghost border border-zinc-800'}`} onClick={() => setMine((m) => !m)}>
              {mine ? 'Only my tasks' : 'Everyone'}
            </button>
            <button className="btn-primary" onClick={() => ui.openTask({ status: 'todo', due_date: today, assignee: me?.email })}>
              <PlusIcon className="h-4 w-4" /> Task
            </button>
          </div>
        }
      />

      <div className="card mb-5 overflow-x-auto py-3">
        <div className="flex min-w-max gap-1.5">
          {strip.map((d) => {
            const n = upcoming.filter((i) => i.date === d).length
            const [y, m, dd] = d.split('-').map(Number)
            const date = new Date(y, m - 1, dd)
            const weekend = date.getDay() === 0 || date.getDay() === 6
            return (
              <a
                key={d}
                href={`#day-${d}`}
                onClick={(e) => {
                  e.preventDefault()
                  document.getElementById(`day-${d}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                }}
                className={`flex w-11 flex-col items-center rounded-xl py-1.5 text-center transition hover:bg-zinc-800 ${d === today ? 'bg-indigo-500/15 ring-1 ring-indigo-400/50' : ''}`}
              >
                <span className={`text-[10px] uppercase ${weekend ? 'text-zinc-600' : 'text-zinc-500'}`}>{date.toLocaleDateString('en-GB', { weekday: 'short' })}</span>
                <span className="text-sm font-semibold">{dd}</span>
                <span className="mt-1 flex h-1.5 gap-0.5">
                  {Array.from({ length: Math.min(n, 4) }, (_, i) => (
                    <span key={i} className="h-1.5 w-1.5 rounded-full bg-indigo-400" />
                  ))}
                </span>
              </a>
            )
          })}
        </div>
      </div>

      {late.length > 0 && (
        <Section id="late" title={`Late · ${late.length}`} tone="late">
          {late.map((i) => <Row key={key(i)} item={i} today={today} />)}
        </Section>
      )}

      {days.map((d) => {
        const list = upcoming.filter((i) => i.date === d)
        return (
          <Section key={d} id={`day-${d}`} title={dayTitle(d, today)} tone={d === today ? 'today' : undefined}>
            {list.length ? list.map((i) => <Row key={key(i)} item={i} today={today} />) : <p className="px-1 py-2 text-sm text-zinc-500">Nothing planned. Quiet night at camp. 🌙</p>}
          </Section>
        )
      })}
    </>
  )
}

const key = (i: Item) => (i.type === 'task' ? `t-${i.task.id}` : `r-${i.r.id}`)

function Section({ id, title, tone, children }: { id: string; title: string; tone?: 'late' | 'today'; children: React.ReactNode }) {
  return (
    <section id={id} className="mb-5 scroll-mt-24">
      <h2 className={`mb-2 text-sm font-semibold ${tone === 'late' ? 'text-red-300' : tone === 'today' ? 'text-indigo-300' : 'text-zinc-300'}`}>{title}</h2>
      <div className="card divide-y divide-zinc-800/70 p-0">{children}</div>
    </section>
  )
}

function Row({ item, today }: { item: Item; today: string }) {
  const { tasks, restaurants, log } = useData()
  const ui = useUI()
  const lateTag = item.date < today

  if (item.type === 'task') {
    const t = item.task
    const p = PRIORITIES.find((x) => x.id === t.priority)!
    return (
      <div className="flex items-center gap-3 px-4 py-3">
        <button
          aria-label="Mark done"
          className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border border-zinc-600 text-transparent transition hover:border-emerald-400 hover:text-emerald-400"
          onClick={() => {
            chime('click')
            void tasks.update(t.id, { status: 'done' })
          }}
        >
          <CheckIcon className="h-4 w-4" />
        </button>
        <button className="min-w-0 flex-1 text-left" onClick={() => ui.openTask(t)}>
          <div className="flex items-center gap-2">
            <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${p.dot}`} />
            <span className="truncate text-sm">{t.title}</span>
          </div>
          <div className="text-xs text-zinc-500">Task{lateTag ? ` · due ${item.date}` : ''}{t.status === 'doing' ? ' · in progress' : ''}</div>
        </button>
        <Avatar email={t.assignee} />
      </div>
    )
  }

  const r = item.r
  const s = STAGES.find((x) => x.id === r.stage)!
  const snooze = (days: number) => restaurants.update(r.id, { next_step_date: addDays(today, days) })
  return (
    <div className="flex items-center gap-3 px-4 py-3">
      <span className="flex h-6 w-6 shrink-0 items-center justify-center text-base">🍽️</span>
      <button className="min-w-0 flex-1 text-left" onClick={() => ui.openRestaurant(r)}>
        <div className="flex items-center gap-2">
          <span className="truncate text-sm font-medium">{r.name}</span>
          <span className={`chip ${s.chip}`}>{s.label}</span>
        </div>
        <div className="truncate text-xs text-zinc-500">{r.next_step || 'Follow up'}{lateTag ? ` · was due ${item.date}` : ''}</div>
      </button>
      <div className="flex shrink-0 gap-1">
        <button className="rounded-lg px-2 py-1 text-xs text-zinc-400 hover:bg-zinc-800" title="Move to tomorrow" onClick={() => snooze(1)}>
          +1d
        </button>
        <button className="rounded-lg px-2 py-1 text-xs text-zinc-400 hover:bg-zinc-800" title="Move one week" onClick={() => snooze(7)}>
          +1w
        </button>
        <button
          className="rounded-lg px-2 py-1 text-xs text-emerald-300 hover:bg-emerald-500/10"
          title="Done: clear this follow-up and log it"
          onClick={() => {
            chime('click')
            void log('note', r.name, { detail: `Done: ${r.next_step || 'follow-up'}`, restaurant_id: r.id })
            void restaurants.update(r.id, { next_step: '', next_step_date: null })
          }}
        >
          Done
        </button>
      </div>
    </div>
  )
}
