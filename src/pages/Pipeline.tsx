import { useEffect, useMemo, useState } from 'react'
import { useData } from '../lib/data'
import { formatDate, isOverdue, todayISO } from '../lib/dates'
import { formatEUR } from '../lib/money'
import { STAGES, type Restaurant, type Stage } from '../lib/types'
import { PageHeader, Spinner } from '../components/ui'
import { CalendarIcon, PlusIcon } from '../components/icons'
import Board from '../components/Board'
import RestaurantModal, { type RestaurantDraft } from '../components/RestaurantModal'

type View = 'board' | 'table'
type SortKey = 'name' | 'city' | 'stage' | 'monthly_price' | 'next_step_date'
const stageColumn = (r: Restaurant) => r.stage
const stageInfo = (s: Stage) => STAGES.find((x) => x.id === s)!
const stageIndex = (s: Stage) => STAGES.findIndex((x) => x.id === s)

function load<T>(key: string, fallback: T): T {
  try {
    const v = localStorage.getItem(key)
    return v ? (JSON.parse(v) as T) : fallback
  } catch {
    return fallback
  }
}
function save(key: string, v: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(v))
  } catch {
    /* ignore */
  }
}

export default function Pipeline() {
  const { restaurants } = useData()
  const [view, setView] = useState<View>(() => load('pipeline-view', 'board'))
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState<{ key: SortKey; asc: boolean }>(() => load('pipeline-sort', { key: 'next_step_date', asc: true }))
  const [editing, setEditing] = useState<RestaurantDraft | null>(null)

  useEffect(() => save('pipeline-view', view), [view])
  useEffect(() => save('pipeline-sort', sort), [sort])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return restaurants.rows
    return restaurants.rows.filter((r) => [r.name, r.city, r.contact_person, r.notes].some((f) => f.toLowerCase().includes(q)))
  }, [restaurants.rows, query])

  const paying = restaurants.rows.filter((r) => r.stage === 'paying')
  const mrr = paying.reduce((sum, r) => sum + Number(r.monthly_price), 0)
  const counts = Object.fromEntries(STAGES.map((s) => [s.id, restaurants.rows.filter((r) => r.stage === s.id).length]))

  return (
    <>
      <PageHeader
        title="Pipeline"
        subtitle={`${paying.length} paying · ${formatEUR(mrr)} / month`}
        actions={
          <button className="btn-primary" onClick={() => setEditing({ stage: 'lead' })}>
            <PlusIcon className="h-4 w-4" /> Add restaurant
          </button>
        }
      />

      {/* Stage summary */}
      <div className="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4 md:mx-0 md:flex-wrap md:px-0">
        {STAGES.map((s) => (
          <span key={s.id} className={`chip shrink-0 px-2.5 py-1 ${s.chip}`}>
            {s.label} <span className="font-semibold">{counts[s.id]}</span>
          </span>
        ))}
      </div>

      <div className="mb-5 flex gap-2">
        <input className="input py-2" placeholder="Search name, city, contact…" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search restaurants" />
        <div className="flex shrink-0 rounded-xl bg-zinc-900 p-1" role="tablist" aria-label="View">
          {(['board', 'table'] as const).map((v) => (
            <button
              key={v}
              role="tab"
              aria-selected={view === v}
              onClick={() => setView(v)}
              className={`rounded-lg px-3 py-1.5 text-sm capitalize ${view === v ? 'bg-zinc-700 text-white' : 'text-zinc-400'}`}
            >
              {v}
            </button>
          ))}
        </div>
      </div>

      {restaurants.loading ? (
        <Spinner />
      ) : view === 'board' ? (
        <Board
          layout="scroll"
          columns={STAGES.map((s) => ({ id: s.id, label: s.label, dot: s.dot }))}
          items={filtered}
          getColumn={stageColumn}
          renderCard={(r, dragging) => <RestaurantCard r={r} dragging={dragging} />}
          onMove={(id, column, position) => {
            const r = restaurants.rows.find((x) => x.id === id)
            const values: Partial<Restaurant> = { stage: column as Stage, position }
            if (column === 'paying' && r && !r.start_date) values.start_date = todayISO()
            restaurants.update(id, values)
          }}
          onOpen={(r) => setEditing(r)}
          onAdd={(c) => setEditing({ stage: c as Stage })}
        />
      ) : (
        <RestaurantTable rows={filtered} sort={sort} setSort={setSort} onOpen={setEditing} onStage={(r, stage) => {
          const values: Partial<Restaurant> = { stage }
          if (stage === 'paying' && !r.start_date) values.start_date = todayISO()
          restaurants.update(r.id, values)
        }} />
      )}

      {editing && <RestaurantModal restaurant={editing} onClose={() => setEditing(null)} />}
    </>
  )
}

function NextStep({ r, compact }: { r: Restaurant; compact?: boolean }) {
  if (!r.next_step && !r.next_step_date) return null
  const late = r.stage !== 'paying' && r.stage !== 'lost' && isOverdue(r.next_step_date)
  return (
    <div className={`flex items-center gap-1.5 text-xs ${late ? 'text-red-300' : 'text-zinc-400'}`}>
      {r.next_step_date && (
        <span className={`chip shrink-0 ${late ? 'bg-red-500/15' : 'bg-zinc-800'}`}>
          <CalendarIcon className="h-3 w-3" />
          {formatDate(r.next_step_date)}
        </span>
      )}
      {r.next_step && <span className={compact ? 'truncate' : 'line-clamp-2'}>{r.next_step}</span>}
    </div>
  )
}

function RestaurantCard({ r, dragging }: { r: Restaurant; dragging?: boolean }) {
  return (
    <div
      className={`cursor-grab select-none space-y-2 rounded-xl border bg-zinc-900 p-3 active:cursor-grabbing ${
        dragging ? 'border-indigo-400 shadow-2xl' : 'border-zinc-800 hover:border-zinc-700'
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate text-sm font-medium">{r.name}</p>
          <p className="truncate text-xs text-zinc-500">{[r.city, r.contact_person].filter(Boolean).join(' · ') || '—'}</p>
        </div>
        <span className="shrink-0 text-xs font-medium text-zinc-300">{formatEUR(Number(r.monthly_price))}</span>
      </div>
      <NextStep r={r} />
      {r.phone && (
        <a
          href={`tel:${r.phone.replace(/\s/g, '')}`}
          onClick={(e) => e.stopPropagation()}
          className="inline-block text-xs text-indigo-300 underline-offset-2 hover:underline"
        >
          {r.phone}
        </a>
      )}
    </div>
  )
}

function RestaurantTable({
  rows,
  sort,
  setSort,
  onOpen,
  onStage,
}: {
  rows: Restaurant[]
  sort: { key: SortKey; asc: boolean }
  setSort: (s: { key: SortKey; asc: boolean }) => void
  onOpen: (r: Restaurant) => void
  onStage: (r: Restaurant, s: Stage) => void
}) {
  const sorted = useMemo(() => {
    const dir = sort.asc ? 1 : -1
    return [...rows].sort((a, b) => {
      let x: string | number, y: string | number
      if (sort.key === 'stage') [x, y] = [stageIndex(a.stage), stageIndex(b.stage)]
      else if (sort.key === 'monthly_price') [x, y] = [Number(a.monthly_price), Number(b.monthly_price)]
      else if (sort.key === 'next_step_date') {
        // Empty dates always at the bottom.
        if (!a.next_step_date || !b.next_step_date) return a.next_step_date ? -1 : b.next_step_date ? 1 : 0
        ;[x, y] = [a.next_step_date, b.next_step_date]
      } else [x, y] = [a[sort.key].toLowerCase(), b[sort.key].toLowerCase()]
      return x < y ? -dir : x > y ? dir : 0
    })
  }, [rows, sort])

  if (rows.length === 0) return <div className="card text-sm text-zinc-400">No restaurants yet. Add your first lead!</div>

  const Th = ({ k, children, className = '' }: { k: SortKey; children: string; className?: string }) => (
    <th className={`px-3 py-2.5 font-medium ${className}`}>
      <button className="inline-flex items-center gap-1 hover:text-zinc-200" onClick={() => setSort({ key: k, asc: sort.key === k ? !sort.asc : true })}>
        {children}
        {sort.key === k && <span>{sort.asc ? '↑' : '↓'}</span>}
      </button>
    </th>
  )

  return (
    <>
      {/* Phone: a simple tappable list */}
      <div className="mb-3 flex items-center gap-2 md:hidden">
        <span className="text-xs text-zinc-500">Sort</span>
        <select
          className="select w-auto py-1.5 text-sm"
          value={sort.key}
          onChange={(e) => setSort({ key: e.target.value as SortKey, asc: true })}
          aria-label="Sort by"
        >
          <option value="next_step_date">Next step date</option>
          <option value="name">Name</option>
          <option value="city">City</option>
          <option value="stage">Stage</option>
          <option value="monthly_price">Price</option>
        </select>
      </div>
      <ul className="divide-y divide-zinc-800 overflow-hidden rounded-2xl border border-zinc-800 md:hidden">
        {sorted.map((r) => {
          const s = stageInfo(r.stage)
          return (
            <li key={r.id}>
              <button className="w-full space-y-1.5 bg-zinc-900/40 p-3 text-left active:bg-zinc-800" onClick={() => onOpen(r)}>
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate font-medium">{r.name}</span>
                  <span className={`chip shrink-0 ${s.chip}`}>{s.label}</span>
                </div>
                <div className="flex justify-between gap-2 text-xs text-zinc-500">
                  <span className="truncate">{[r.city, r.contact_person].filter(Boolean).join(' · ') || '—'}</span>
                  <span className="shrink-0">{formatEUR(Number(r.monthly_price))}</span>
                </div>
                <NextStep r={r} compact />
              </button>
            </li>
          )
        })}
      </ul>

      {/* Tablet / desktop: a real table */}
      <div className="hidden overflow-x-auto rounded-2xl border border-zinc-800 md:block">
        <table className="w-full text-left text-sm">
          <thead className="bg-zinc-900/80 text-xs text-zinc-400">
            <tr>
              <Th k="name">Restaurant</Th>
              <Th k="city">City</Th>
              <Th k="stage">Stage</Th>
              <Th k="monthly_price" className="text-right">Price</Th>
              <Th k="next_step_date">Next step</Th>
              <th className="px-3 py-2.5 font-medium">Contact</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-800">
            {sorted.map((r) => (
              <tr key={r.id} className="cursor-pointer hover:bg-zinc-900/60" onClick={() => onOpen(r)}>
                <td className="px-3 py-2.5 font-medium">{r.name}</td>
                <td className="px-3 py-2.5 text-zinc-400">{r.city}</td>
                <td className="px-3 py-2.5" onClick={(e) => e.stopPropagation()}>
                  <select
                    className={`chip cursor-pointer appearance-none border-0 py-1 outline-none ${stageInfo(r.stage).chip}`}
                    value={r.stage}
                    onChange={(e) => onStage(r, e.target.value as Stage)}
                    aria-label={`Stage for ${r.name}`}
                  >
                    {STAGES.map((s) => (
                      <option key={s.id} value={s.id} className="bg-zinc-900 text-zinc-100">{s.label}</option>
                    ))}
                  </select>
                </td>
                <td className="px-3 py-2.5 text-right tabular-nums">{formatEUR(Number(r.monthly_price))}</td>
                <td className="max-w-[16rem] px-3 py-2.5"><NextStep r={r} compact /></td>
                <td className="px-3 py-2.5 text-zinc-400">
                  <div>{r.contact_person}</div>
                  {r.phone && (
                    <a href={`tel:${r.phone.replace(/\s/g, '')}`} onClick={(e) => e.stopPropagation()} className="text-xs text-indigo-300 hover:underline">
                      {r.phone}
                    </a>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  )
}
