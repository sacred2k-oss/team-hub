import { useMemo, useState } from 'react'
import { useData } from '../lib/data'
import { formatEUR } from '../lib/money'
import { todayISO } from '../lib/dates'
import { STAGES, STAGE_ODDS, type Restaurant } from '../lib/types'
import { PageHeader } from '../components/ui'
import { useUI } from '../lib/ui'

const MILESTONES = [
  { at: 79, label: 'First paying customer', emoji: '🔥' },
  { at: 500, label: '€500 MRR · rent money', emoji: '🏕️' },
  { at: 1000, label: '€1k MRR', emoji: '⛺' },
  { at: 2500, label: '€2.5k MRR · ramen profitable', emoji: '🍜' },
  { at: 5000, label: '€5k MRR', emoji: '🦇' },
  { at: 10000, label: '€10k MRR · the big cave', emoji: '🏰' },
]

function monthKey(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}
function monthLabel(key: string) {
  const [y, m] = key.split('-').map(Number)
  return new Date(y, m - 1, 1).toLocaleDateString('en-GB', { month: 'short' })
}

/** MRR at the end of each month, from paying restaurants' start dates. */
function mrrHistory(paying: Restaurant[]) {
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

export default function Money() {
  const { restaurants, goals } = useData()
  const ui = useUI()
  const rows = restaurants.rows
  const paying = rows.filter((r) => r.stage === 'paying')
  const mrr = paying.reduce((s, r) => s + Number(r.monthly_price), 0)
  const open = rows.filter((r) => r.stage !== 'paying' && r.stage !== 'lost')
  const weighted = Math.round(open.reduce((s, r) => s + Number(r.monthly_price) * STAGE_ODDS[r.stage], 0))
  const avg = paying.length ? mrr / paying.length : 0
  const earned = paying.reduce((s, r) => {
    if (!r.start_date) return s
    const [y, m] = r.start_date.split('-').map(Number)
    const now = new Date()
    const months = (now.getFullYear() - y) * 12 + (now.getMonth() + 1 - m) + 1
    return s + Math.max(1, months) * Number(r.monthly_price)
  }, 0)
  const history = useMemo(() => mrrHistory(paying), [paying])
  const lost = rows.filter((r) => r.stage === 'lost').length
  const winRate = paying.length + lost ? Math.round((paying.length / (paying.length + lost)) * 100) : null

  const goal = goals.rows.find((g) => g.is_active)
  const next = MILESTONES.find((m) => mrr < m.at)

  return (
    <>
      <PageHeader title="Revenue" subtitle="Restaurant agency · what comes in every month, and where it's heading." />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Big label="MRR" value={formatEUR(mrr)} sub={`${paying.length} paying`} accent="text-emerald-300" />
        <Big label="ARR" value={formatEUR(mrr * 12)} sub="MRR × 12" />
        <Big label="Forecast MRR" value={formatEUR(mrr + weighted)} sub={`+${formatEUR(weighted)} weighted pipeline`} accent="text-indigo-300" />
        <Big label="Earned so far" value={formatEUR(earned)} sub={avg ? `avg ${formatEUR(avg)} / restaurant` : 'from start dates'} />
      </div>

      <section className="card mt-4">
        <div className="mb-3 flex items-end justify-between gap-3">
          <div>
            <h2 className="font-medium">MRR over time</h2>
            <p className="text-xs text-zinc-500">Based on each paying restaurant's start date. Dashed = forecast if the pipeline converts as usual.</p>
          </div>
        </div>
        <MrrChart history={history} forecast={mrr + weighted} />
      </section>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <section className="card">
          <h2 className="font-medium">Sales funnel</h2>
          <p className="mb-4 text-xs text-zinc-500">How many restaurants reached each stage.</p>
          <Funnel rows={rows} />
          <div className="mt-4 flex flex-wrap gap-2 text-xs">
            <span className="chip bg-zinc-800 text-zinc-300">Win rate: {winRate === null ? '—' : `${winRate}%`}</span>
            <span className="chip bg-red-500/15 text-red-300">{lost} lost</span>
            <span className="chip bg-zinc-800 text-zinc-300">{open.length} still open</span>
          </div>
        </section>

        <section className="card">
          <h2 className="font-medium">Milestones</h2>
          <p className="mb-3 text-xs text-zinc-500">
            {next ? `${formatEUR(next.at - mrr)} more MRR to unlock “${next.label}”.` : 'Every milestone unlocked. Legend.'}
          </p>
          <ul className="space-y-2">
            {MILESTONES.map((m) => {
              const done = mrr >= m.at
              const pct = Math.min(100, (mrr / m.at) * 100)
              return (
                <li key={m.at} className={`flex items-center gap-3 rounded-xl border px-3 py-2 ${done ? 'border-indigo-400/40 bg-indigo-500/10' : 'border-zinc-800'}`}>
                  <span className={`text-xl ${done ? '' : 'opacity-30 grayscale'}`}>{m.emoji}</span>
                  <div className="min-w-0 flex-1">
                    <div className={`text-sm ${done ? 'text-zinc-100' : 'text-zinc-400'}`}>{m.label}</div>
                    {!done && (
                      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-zinc-800">
                        <div className="h-full rounded-full bg-indigo-500/70" style={{ width: `${pct}%` }} />
                      </div>
                    )}
                  </div>
                  {done && <span className="text-xs text-indigo-300">unlocked</span>}
                </li>
              )
            })}
          </ul>
        </section>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        {goal && <GoalPace title={goal.title} target={goal.target_count} deadline={goal.deadline} current={paying.length} />}
        <section className="card">
          <h2 className="mb-2 font-medium">Paying restaurants</h2>
          {paying.length === 0 ? (
            <p className="py-2 text-sm text-zinc-500">No paying restaurants yet. The first one is the hardest.</p>
          ) : (
            <ul className="divide-y divide-zinc-800/70">
              {[...paying]
                .sort((a, b) => Number(b.monthly_price) - Number(a.monthly_price))
                .map((r) => (
                  <li key={r.id}>
                    <button className="flex w-full items-center justify-between gap-3 py-2 text-left text-sm hover:text-white" onClick={() => ui.openRestaurant(r)}>
                      <span className="min-w-0 truncate">
                        {r.name} <span className="text-zinc-500">· {r.city}</span>
                      </span>
                      <span className="shrink-0 tabular-nums text-emerald-300">{formatEUR(Number(r.monthly_price))}</span>
                    </button>
                  </li>
                ))}
            </ul>
          )}
        </section>
      </div>
    </>
  )
}

function Big({ label, value, sub, accent }: { label: string; value: string; sub?: string; accent?: string }) {
  return (
    <div className="card">
      <div className="text-xs text-zinc-400">{label}</div>
      <div className={`mt-1 text-2xl font-semibold tabular-nums tracking-tight sm:text-3xl ${accent ?? ''}`}>{value}</div>
      {sub && <div className="mt-0.5 truncate text-[11px] text-zinc-500">{sub}</div>}
    </div>
  )
}

function MrrChart({ history, forecast }: { history: { key: string; mrr: number; count: number }[]; forecast: number }) {
  const [hover, setHover] = useState<number | null>(null)
  const W = 640
  const H = 200
  const pad = { l: 8, r: 8, t: 16, b: 24 }
  const n = history.length
  const steps = n + 2 // two forecast months
  const max = Math.max(100, forecast, ...history.map((h) => h.mrr)) * 1.15
  const x = (i: number) => pad.l + (i / (steps - 1)) * (W - pad.l - pad.r)
  const y = (v: number) => pad.t + (1 - v / max) * (H - pad.t - pad.b)
  const line = history.map((h, i) => `${i ? 'L' : 'M'}${x(i)},${y(h.mrr)}`).join('')
  const area = `${line}L${x(n - 1)},${y(0)}L${x(0)},${y(0)}Z`
  const last = history[n - 1]?.mrr ?? 0
  const fc = `M${x(n - 1)},${y(last)}L${x(n)},${y(last + (forecast - last) / 2)}L${x(n + 1)},${y(forecast)}`
  const h = hover !== null ? history[hover] : null

  return (
    <div className="relative">
      <svg viewBox={`0 0 ${W} ${H}`} className="h-52 w-full" onMouseLeave={() => setHover(null)}>
        <defs>
          <linearGradient id="mrr-fill" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor="#ff9900" stopOpacity="0.45" />
            <stop offset="1" stopColor="#ff9900" stopOpacity="0" />
          </linearGradient>
        </defs>
        {[0.25, 0.5, 0.75, 1].map((f) => (
          <line key={f} x1={pad.l} x2={W - pad.r} y1={y(max * f)} y2={y(max * f)} stroke="#222222" strokeDasharray="3 5" />
        ))}
        <path d={area} fill="url(#mrr-fill)" />
        <path d={line} fill="none" stroke="#ff9900" strokeWidth="2.5" strokeLinejoin="round" />
        <path d={fc} fill="none" stroke="#ff9900" strokeOpacity="0.6" strokeWidth="2" strokeDasharray="5 5" />
        <circle cx={x(n + 1)} cy={y(forecast)} r="4" fill="#000000" stroke="#ff9900" strokeOpacity="0.6" strokeWidth="2" />
        {history.map((p, i) => (
          <g key={p.key}>
            <rect x={x(i) - W / steps / 2} y={0} width={W / steps} height={H} fill="transparent" onMouseEnter={() => setHover(i)} />
            <circle cx={x(i)} cy={y(p.mrr)} r={hover === i ? 5 : 3} fill="#ffc24d" />
            <text x={x(i)} y={H - 6} textAnchor="middle" fontSize="11" fill="#686868">
              {monthLabel(p.key)}
            </text>
          </g>
        ))}
        <text x={x(n + 1)} y={H - 6} textAnchor="end" fontSize="11" fill="#b36300">
          forecast
        </text>
      </svg>
      <div className="pointer-events-none absolute left-2 top-0 rounded-lg bg-zinc-950/80 px-2.5 py-1.5 text-xs">
        {h ? (
          <>
            <span className="text-zinc-400">{monthLabel(h.key)} {h.key.slice(0, 4)}: </span>
            <span className="font-semibold text-zinc-100">{formatEUR(h.mrr)}</span>
            <span className="text-zinc-500"> · {h.count} paying</span>
          </>
        ) : (
          <>
            <span className="text-zinc-400">Forecast: </span>
            <span className="font-semibold text-indigo-300">{formatEUR(forecast)}</span>
          </>
        )}
      </div>
    </div>
  )
}

function Funnel({ rows }: { rows: Restaurant[] }) {
  const order = STAGES.filter((s) => s.id !== 'lost')
  const idx = (s: string) => order.findIndex((o) => o.id === s)
  // A lost restaurant counts as having been a lead.
  const reached = order.map((_s, i) => rows.filter((r) => (r.stage === 'lost' ? 0 : idx(r.stage)) >= i).length)
  const top = Math.max(1, reached[0])
  return (
    <div className="space-y-2.5">
      {order.map((s, i) => {
        const conv = i > 0 && reached[i - 1] ? Math.round((reached[i] / reached[i - 1]) * 100) : null
        return (
          <div key={s.id}>
            <div className="mb-1 flex items-center justify-between text-xs">
              <span className="flex items-center gap-1.5 text-zinc-300">
                <span className={`h-2 w-2 rounded-full ${s.dot}`} />
                {s.label}
              </span>
              <span className="tabular-nums text-zinc-400">
                {reached[i]}
                {conv !== null && <span className="ml-2 text-zinc-600">{conv}% from previous</span>}
              </span>
            </div>
            <div className="h-6 overflow-hidden rounded-lg bg-zinc-800/60">
              <div
                className="h-full rounded-lg bg-gradient-to-r from-indigo-600 to-indigo-400 transition-all duration-700"
                style={{ width: `${Math.max(2, (reached[i] / top) * 100)}%`, opacity: 0.45 + (i / order.length) * 0.55 }}
              />
            </div>
          </div>
        )
      })}
    </div>
  )
}

function GoalPace({ title, target, deadline, current }: { title: string; target: number; deadline: string | null; current: number }) {
  const left = Math.max(0, target - current)
  let days: number | null = null
  if (deadline) {
    const [y, m, d] = deadline.split('-').map(Number)
    const t = new Date()
    t.setHours(0, 0, 0, 0)
    days = Math.round((new Date(y, m - 1, d).getTime() - t.getTime()) / 86_400_000)
  }
  return (
    <section className="card">
      <h2 className="font-medium">Goal pace</h2>
      <p className="mb-3 text-xs text-zinc-500">{title}</p>
      {left === 0 ? (
        <p className="text-lg">🏆 Goal reached. Time to set a bigger one.</p>
      ) : days !== null && days > 0 ? (
        <>
          <div className="font-display text-3xl font-semibold">
            1 new restaurant every <span className="text-indigo-300">{Math.max(1, Math.floor(days / left))} days</span>
          </div>
          <p className="mt-2 text-sm text-zinc-400">
            {left} more to sign · {days} days left · {Math.ceil(days / 7)} weeks
          </p>
        </>
      ) : (
        <p className="text-sm text-zinc-400">{left} more to sign{days !== null ? ' · deadline passed' : ''}.</p>
      )}
    </section>
  )
}
