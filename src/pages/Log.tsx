import { useMemo, useState, type FormEvent } from 'react'
import { useAuth } from '../lib/auth'
import { useData } from '../lib/data'
import { SALES_KINDS } from '../lib/activityText'
import { chime } from '../lib/sound'
import type { Activity } from '../lib/types'
import { PageHeader, Spinner } from '../components/ui'
import ActivityList from '../components/ActivityList'
import UpgradeHint from '../components/UpgradeHint'
import Campfire from '../components/Campfire'

const FILTERS = [
  { id: 'all', label: 'Everything' },
  { id: 'talk', label: '💬 Fireside talk' },
  { id: 'sales', label: '🍽️ Sales' },
  { id: 'tasks', label: '✅ Tasks' },
  { id: 'checkin', label: '📝 Check-ins' },
] as const
type Filter = (typeof FILTERS)[number]['id']

function keep(a: Activity, f: Filter) {
  if (f === 'all') return true
  if (f === 'talk') return a.kind === 'note' && !a.restaurant_id
  if (f === 'sales') return (SALES_KINDS as readonly string[]).includes(a.kind) || (a.kind === 'note' && !!a.restaurant_id)
  if (f === 'tasks') return a.kind === 'task_created' || a.kind === 'task_done'
  return a.kind === 'checkin'
}

function dayLabel(iso: string) {
  const d = new Date(iso)
  const today = new Date()
  const y = new Date()
  y.setDate(today.getDate() - 1)
  if (d.toDateString() === today.toDateString()) return 'Today'
  if (d.toDateString() === y.toDateString()) return 'Yesterday'
  return d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })
}

export default function Log() {
  const { members } = useAuth()
  const { activity, log } = useData()
  const [filter, setFilter] = useState<Filter>('all')
  const [who, setWho] = useState('')
  const [msg, setMsg] = useState('')
  const [limit, setLimit] = useState(60)

  const list = useMemo(
    () =>
      [...activity.rows]
        .filter((a) => keep(a, filter) && (!who || a.actor === who))
        .sort((a, b) => b.created_at.localeCompare(a.created_at)),
    [activity.rows, filter, who],
  )
  const days = useMemo(() => {
    const out: { label: string; items: Activity[] }[] = []
    for (const a of list.slice(0, limit)) {
      const label = dayLabel(a.created_at)
      if (out[out.length - 1]?.label === label) out[out.length - 1].items.push(a)
      else out.push({ label, items: [a] })
    }
    return out
  }, [list, limit])

  async function post(e: FormEvent) {
    e.preventDefault()
    const text = msg.trim()
    if (!text) return
    setMsg('')
    chime('soft')
    await log('note', 'Fireside', { detail: text })
  }

  if (activity.missing) {
    return (
      <>
        <PageHeader title="Campfire log" />
        <UpgradeHint what="The Campfire log" />
      </>
    )
  }

  return (
    <>
      <PageHeader title="Campfire log" subtitle="Everything that happened around the fire. Updates live." />

      <form onSubmit={post} className="card mb-4 flex items-center gap-3">
        <Campfire className="hidden h-10 w-11 shrink-0 sm:block" />
        <input className="input flex-1" placeholder="Say something at the fire… (ideas, wins, links)" value={msg} onChange={(e) => setMsg(e.target.value)} maxLength={500} />
        <button className="btn-primary shrink-0" disabled={!msg.trim()}>
          Post
        </button>
      </form>

      <div className="mb-4 flex flex-wrap items-center gap-2">
        {FILTERS.map((f) => (
          <button
            key={f.id}
            onClick={() => setFilter(f.id)}
            className={`chip px-3 py-1.5 text-sm ${filter === f.id ? 'bg-indigo-500 text-zinc-950' : 'bg-zinc-800/80 text-zinc-300 hover:bg-zinc-700'}`}
          >
            {f.label}
          </button>
        ))}
        <select className="select ml-auto w-auto py-1.5 text-sm" value={who} onChange={(e) => setWho(e.target.value)}>
          <option value="">Both of us</option>
          {members.map((m) => (
            <option key={m.email} value={m.email}>
              {m.display_name}
            </option>
          ))}
        </select>
      </div>

      {activity.loading ? (
        <Spinner />
      ) : days.length === 0 ? (
        <div className="card py-10 text-center text-sm text-zinc-500">The log is empty. Add a task, move a restaurant or say hi at the fire.</div>
      ) : (
        <div className="space-y-5">
          {days.map((d) => (
            <section key={d.label}>
              <h2 className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-zinc-500">{d.label}</h2>
              <div className="card p-2">
                <ActivityList items={d.items} />
              </div>
            </section>
          ))}
          {list.length > limit && (
            <button className="btn-ghost w-full border border-zinc-800" onClick={() => setLimit((l) => l + 60)}>
              Show older
            </button>
          )}
        </div>
      )}
    </>
  )
}
