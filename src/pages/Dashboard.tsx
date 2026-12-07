import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import { useData } from '../lib/data'
import { addDays, formatDate, mondayOf, todayIn, todayISO } from '../lib/dates'
import { formatEUR } from '../lib/money'
import { cityOf, formatDay, formatDuration, formatTime, isAwake, overlapWindows, partsIn } from '../lib/time'
import { PRIORITIES, STAGES, STAGE_ODDS, type Goal, type Restaurant, type Task, type TeamMember } from '../lib/types'
import { AGENCY_NAME, AWAKE_FROM, AWAKE_TO } from '../config'
import Verse from '../components/Verse'
import Avatar from '../components/Avatar'
import Modal from '../components/Modal'
import ActivityList from '../components/ActivityList'
import { useUI } from '../lib/ui'
import { usePresence } from '../lib/presence'
import { useToast } from '../lib/toast'
import { streak } from '../lib/streak'
import { chime } from '../lib/sound'
import { copyText } from '../lib/templates'
import { daysSince, headline, monthLabel, weekStats, weeklyReport } from '../lib/metrics'

/** Re-renders every `ms` so clocks stay current. */
function useNow(ms = 15_000) {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), ms)
    return () => clearInterval(t)
  }, [ms])
  return now
}

/** The command center: every number, today's work and what needs attention, on one screen. */
export default function Dashboard() {
  const { me, members } = useAuth()
  const { tasks, restaurants, goals, checkins, activity } = useData()
  const ui = useUI()
  const toast = useToast()
  const { isOnline, wave } = usePresence()
  const now = useNow()
  const partner = members.find((m) => m.email !== me?.email)
  const teamStreak = me ? streak(checkins.rows, members.map((m) => m.email), me.timezone) : 0
  const recent = [...activity.rows].sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 8)
  const h = useMemo(() => headline(restaurants.rows, tasks.rows), [restaurants.rows, tasks.rows])
  const goal = goals.rows.filter((g) => g.is_active).sort((a, b) => a.created_at.localeCompare(b.created_at))[0]

  const hour = me ? partsIn(now, me.timezone).hour : now.getHours()
  const greeting = hour < 5 ? 'Still up' : hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'

  async function copyReport() {
    if (!me) return
    const text = weeklyReport({ agency: AGENCY_NAME, me, members, restaurants: restaurants.rows, tasks: tasks.rows, activity: activity.rows })
    if (await copyText(text)) toast('📋 Weekly report copied. Paste it anywhere.')
  }

  return (
    <>
      {/* ---------- Header ---------- */}
      <div className="mb-3 flex flex-wrap items-end justify-between gap-3 border-b border-zinc-800 pb-3">
        <div className="min-w-0">
          <h1 className="font-mono text-[15px] font-semibold uppercase tracking-[0.12em] text-indigo-400">
            {greeting}, {me?.display_name.split(' ')[0] ?? ''}
          </h1>
          <p className="mt-0.5 font-mono text-[12px] text-zinc-500">{me ? formatDay(now, me.timezone) : ''}</p>
          <div className="mt-1">
            <Verse compact />
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-px border border-zinc-800 bg-zinc-800">
          <Act onClick={() => ui.openTask({ status: 'todo', assignee: me?.email })} k="N">+ Task</Act>
          <Act onClick={() => ui.openRestaurant({ stage: 'lead' })} k="R">+ Lead</Act>
          <Act to="/quote">+ Offer</Act>
          <Act to="/notes">+ Note</Act>
          <Act onClick={copyReport}>Copy weekly report</Act>
          {partner && (
            <Act onClick={() => wave(partner.email)}>
              <span className={`h-1.5 w-1.5 ${isOnline(partner.email) ? 'bg-emerald-400' : 'bg-zinc-600'}`} />
              Wave {partner.display_name.split(' ')[0]}
            </Act>
          )}
        </div>
      </div>

      {/* ---------- Ticker ---------- */}
      <div className="mb-4 grid grid-cols-2 gap-px border border-zinc-800 bg-zinc-800 sm:grid-cols-4 xl:grid-cols-8">
        <Tick label="MRR" value={formatEUR(h.mrr)} delta={h.mrrDelta} to="/money" />
        <Tick label="ARR" value={formatEUR(h.arr)} to="/money" />
        <Tick label="Paying" value={String(h.paying.length)} sub={goal ? `of ${goal.target_count} goal` : `avg ${formatEUR(h.avgPrice)}`} to="/clients" />
        <Tick label="Forecast" value={formatEUR(h.forecast)} sub={`${formatEUR(h.weighted)} weighted`} to="/money" />
        <Tick label="Pipeline" value={String(h.open.length)} sub="open deals" to="/pipeline" />
        <Tick label="Win rate" value={h.winRate === null ? '—' : `${h.winRate}%`} sub="paying vs lost" to="/pipeline" />
        <Tick label="Overdue" value={String(h.overdue.length)} sub={`${h.openTasks.length} open tasks`} to="/tasks" warn={h.overdue.length > 0} />
        <Tick label="Streak" value={`${teamStreak} wk`} sub="check-ins" to="/checkin" />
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

        <div className="grid gap-4 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <TodayPanel />
          </div>
          <Clocks members={members} now={now} />
        </div>

        <div className="grid gap-4 lg:grid-cols-3">
          <section className="card lg:col-span-2">
            <PanelHead title="MRR · last 12 months" to="/money" link="Revenue →" />
            <MrrBars history={h.history} />
          </section>
          <section className="card">
            <PanelHead title="Pipeline by stage" to="/pipeline" link="Board →" />
            <StageTable rows={restaurants.rows} />
          </section>
        </div>

        <div className="grid gap-4 lg:grid-cols-3">
          <Attention />
          <ThisWeek onCopy={copyReport} />
          <GoalCard goal={goal} current={h.paying.length} />
        </div>

        {!activity.missing && (
          <section className="card">
            <PanelHead title="Live activity" to="/log" link="All activity →" />
            {recent.length ? <ActivityList items={recent} compact /> : <p className="py-3 text-sm text-zinc-500">Quiet so far. Things you both do show up here live.</p>}
          </section>
        )}
      </div>
    </>
  )
}

// ---------------------------------------------------------------------------
// Small building blocks

function Act({ onClick, to, k, children }: { onClick?: () => void; to?: string; k?: string; children: ReactNode }) {
  const cls = 'flex items-center gap-1.5 bg-black px-3 py-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-zinc-300 transition hover:bg-indigo-500 hover:text-black'
  const inner = (
    <>
      {children}
      {k && <span className="text-zinc-600">{k}</span>}
    </>
  )
  return to ? (
    <Link to={to} className={cls}>
      {inner}
    </Link>
  ) : (
    <button onClick={onClick} className={cls}>
      {inner}
    </button>
  )
}

function Tick({ label, value, sub, delta, to, warn }: { label: string; value: string; sub?: string; delta?: number; to: string; warn?: boolean }) {
  return (
    <Link to={to} className="group block bg-zinc-950 px-3 py-2.5 transition hover:bg-zinc-900">
      <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-500 group-hover:text-indigo-400">{label}</div>
      <div className={`mt-0.5 truncate font-mono text-[20px] font-semibold leading-tight ${warn ? 'text-red-400' : 'text-zinc-100'}`}>{value}</div>
      <div className="truncate font-mono text-[11px]">
        {delta !== undefined && delta !== 0 ? (
          <span className={delta > 0 ? 'text-emerald-400' : 'text-red-400'}>
            {delta > 0 ? '▲ +' : '▼ '}
            {formatEUR(delta)} <span className="text-zinc-600">m/m</span>
          </span>
        ) : (
          <span className="text-zinc-600">{sub ?? (delta === 0 ? 'flat m/m' : ' ')}</span>
        )}
      </div>
    </Link>
  )
}

function PanelHead({ title, to, link, right }: { title: string; to?: string; link?: string; right?: ReactNode }) {
  return (
    <div className="mb-2 flex items-center justify-between gap-2">
      <h2>{title}</h2>
      {right}
      {to && (
        <Link to={to} className="font-mono text-[11px] text-zinc-500 hover:text-indigo-300">
          {link}
        </Link>
      )}
    </div>
  )
}

function DateChip({ iso }: { iso: string }) {
  const today = todayISO()
  const late = iso < today
  return (
    <span className={`chip w-[4.5rem] shrink-0 justify-center ${late ? 'bg-red-500/15 text-red-300' : iso === today ? 'bg-indigo-500/15 text-indigo-300' : 'bg-zinc-900 text-zinc-400'}`}>
      {iso === today ? 'TODAY' : formatDate(iso)}
    </span>
  )
}

// ---------------------------------------------------------------------------
// Today: tasks due + restaurant follow-ups, with one-click actions

function TodayPanel() {
  const { me } = useAuth()
  const { tasks, restaurants } = useData()
  const ui = useUI()
  const toast = useToast()
  const [range, setRange] = useState<0 | 7>(0)
  const [who, setWho] = useState<'me' | 'all'>('me')
  const limit = addDays(todayISO(), range)

  const taskRows = tasks.rows
    .filter((t) => t.status !== 'done' && t.due_date && t.due_date <= limit && (who === 'all' || t.assignee === me?.email || !t.assignee))
    .sort((a, b) => a.due_date!.localeCompare(b.due_date!) || prio(b) - prio(a))
  const follow = restaurants.rows
    .filter((r) => r.stage !== 'lost' && r.next_step_date && r.next_step_date <= limit)
    .sort((a, b) => a.next_step_date!.localeCompare(b.next_step_date!))

  async function complete(t: Task) {
    chime('click')
    if (await tasks.update(t.id, { status: 'done' })) toast(`✓ Done: ${t.title}`)
  }
  const snooze = (r: Restaurant, days: number) => restaurants.update(r.id, { next_step_date: addDays(todayISO(), days) })

  const total = taskRows.length + follow.length
  return (
    <section className="card h-full">
      <PanelHead
        title={range === 0 ? `Today · ${total} item${total === 1 ? '' : 's'}` : `Next 7 days · ${total}`}
        right={
          <div className="ml-auto flex gap-px border border-zinc-800 bg-zinc-800 font-mono text-[10px] uppercase">
            {(
              [
                ['me', 'Mine'],
                ['all', 'Both'],
              ] as const
            ).map(([id, l]) => (
              <button key={id} onClick={() => setWho(id)} className={`whitespace-nowrap px-2 py-1 ${who === id ? 'bg-indigo-500 text-black' : 'bg-black text-zinc-400'}`}>
                {l}
              </button>
            ))}
            <span className="w-2 bg-black" />
            {(
              [
                [0, 'Today'],
                [7, '7 days'],
              ] as const
            ).map(([id, l]) => (
              <button key={id} onClick={() => setRange(id)} className={`whitespace-nowrap px-2 py-1 ${range === id ? 'bg-indigo-500 text-black' : 'bg-black text-zinc-400'}`}>
                {l}
              </button>
            ))}
          </div>
        }
      />

      {total === 0 ? (
        <div className="flex flex-col items-center gap-1 py-8 text-center">
          <span className="font-mono text-2xl text-emerald-400">✓ CLEAR</span>
          <span className="text-sm text-zinc-500">{range === 0 ? 'Nothing due today. Check the next 7 days or go find new leads.' : 'Nothing due this week.'}</span>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <div className="label">Tasks ({taskRows.length})</div>
            <ul className="divide-y divide-zinc-900">
              {taskRows.slice(0, 9).map((t) => (
                <li key={t.id} className="group flex items-center gap-2 py-1.5">
                  <button
                    onClick={() => complete(t)}
                    title="Mark done"
                    className="flex h-4 w-4 shrink-0 items-center justify-center border border-zinc-600 text-[10px] text-transparent hover:border-emerald-400 hover:text-emerald-400"
                  >
                    ✓
                  </button>
                  <span className={`h-1.5 w-1.5 shrink-0 ${PRIORITIES.find((p) => p.id === t.priority)?.dot}`} />
                  <button onClick={() => ui.openTask(t)} className="min-w-0 flex-1 truncate text-left text-[13px] hover:text-indigo-300">
                    {t.title}
                  </button>
                  {who === 'all' && <Avatar email={t.assignee} size="sm" />}
                  <DateChip iso={t.due_date!} />
                </li>
              ))}
              {taskRows.length === 0 && <li className="py-2 text-[13px] text-zinc-600">No tasks due.</li>}
            </ul>
            {taskRows.length > 9 && (
              <Link to="/tasks" className="mt-1 block font-mono text-[11px] text-zinc-500 hover:text-indigo-300">
                +{taskRows.length - 9} more →
              </Link>
            )}
          </div>
          <div>
            <div className="label">Follow-ups ({follow.length})</div>
            <ul className="divide-y divide-zinc-900">
              {follow.slice(0, 9).map((r) => {
                const s = STAGES.find((x) => x.id === r.stage)!
                return (
                  <li key={r.id} className="group flex items-center gap-2 py-1.5">
                    <span className={`h-1.5 w-1.5 shrink-0 ${s.dot}`} title={s.label} />
                    <button onClick={() => ui.openRestaurant(r)} className="min-w-0 flex-1 text-left">
                      <span className="block truncate text-[13px] hover:text-indigo-300">{r.name}</span>
                      <span className="block truncate text-[11px] text-zinc-500">{r.next_step || s.label}</span>
                    </button>
                    <span className="hidden shrink-0 gap-px group-hover:flex">
                      {r.phone && (
                        <a href={`tel:${r.phone}`} className="bg-zinc-900 px-1.5 py-0.5 font-mono text-[10px] text-zinc-300 hover:bg-indigo-500 hover:text-black" title="Call">
                          CALL
                        </a>
                      )}
                      <button onClick={() => snooze(r, 2)} className="bg-zinc-900 px-1.5 py-0.5 font-mono text-[10px] text-zinc-300 hover:bg-indigo-500 hover:text-black" title="Move 2 days later">
                        +2D
                      </button>
                    </span>
                    <DateChip iso={r.next_step_date!} />
                  </li>
                )
              })}
              {follow.length === 0 && <li className="py-2 text-[13px] text-zinc-600">No follow-ups due.</li>}
            </ul>
          </div>
        </div>
      )}
    </section>
  )
}
const prio = (t: Task) => (t.priority === 'high' ? 2 : t.priority === 'medium' ? 1 : 0)

// ---------------------------------------------------------------------------
// Charts and tables

function MrrBars({ history }: { history: { key: string; mrr: number; count: number }[] }) {
  const [hover, setHover] = useState<number | null>(null)
  const max = Math.max(100, ...history.map((x) => x.mrr))
  const sel = hover ?? history.length - 1
  const p = history[sel]
  return (
    <div>
      <div className="mb-2 flex items-baseline gap-3 font-mono">
        <span className="text-[22px] font-semibold text-zinc-100">{formatEUR(p?.mrr ?? 0)}</span>
        <span className="text-[11px] text-zinc-500">
          {p ? `${monthLabel(p.key)} ${p.key.slice(0, 4)} · ${p.count} paying` : ''}
        </span>
      </div>
      <div className="flex h-36 items-end gap-1" onMouseLeave={() => setHover(null)}>
        {history.map((x, i) => (
          <div key={x.key} className="flex h-full flex-1 flex-col justify-end" onMouseEnter={() => setHover(i)}>
            <div
              className={`w-full transition-all ${i === sel ? 'bg-indigo-500' : 'bg-indigo-500/35'}`}
              style={{ height: `${Math.max(x.mrr ? 3 : 1, (x.mrr / max) * 100)}%` }}
            />
          </div>
        ))}
      </div>
      <div className="mt-1 flex gap-1 border-t border-zinc-800 pt-1">
        {history.map((x, i) => (
          <span key={x.key} className={`flex-1 text-center font-mono text-[10px] ${i === sel ? 'text-indigo-400' : 'text-zinc-600'}`}>
            {monthLabel(x.key).slice(0, 3)}
          </span>
        ))}
      </div>
    </div>
  )
}

function StageTable({ rows }: { rows: Restaurant[] }) {
  const max = Math.max(1, ...STAGES.map((s) => rows.filter((r) => r.stage === s.id).length))
  return (
    <table className="w-full font-mono text-[12px]">
      <thead>
        <tr className="text-left text-[10px] uppercase tracking-wider text-zinc-600">
          <th className="pb-1 font-medium">Stage</th>
          <th className="pb-1 text-right font-medium">#</th>
          <th className="pb-1 text-right font-medium">€/mo</th>
          <th className="pb-1 text-right font-medium">Odds</th>
        </tr>
      </thead>
      <tbody>
        {STAGES.map((s) => {
          const list = rows.filter((r) => r.stage === s.id)
          const sum = list.reduce((a, r) => a + Number(r.monthly_price), 0)
          return (
            <tr key={s.id} className="border-t border-zinc-900">
              <td className="py-1.5">
                <div className="flex items-center gap-2">
                  <span className={`h-1.5 w-1.5 ${s.dot}`} />
                  <span className="text-zinc-300">{s.label}</span>
                </div>
                <div className="mt-1 h-0.5 bg-zinc-900">
                  <div className="h-full bg-indigo-500/60" style={{ width: `${(list.length / max) * 100}%` }} />
                </div>
              </td>
              <td className="py-1.5 text-right text-zinc-100">{list.length}</td>
              <td className="py-1.5 text-right text-zinc-300">{formatEUR(sum)}</td>
              <td className="py-1.5 text-right text-zinc-600">{Math.round(STAGE_ODDS[s.id] * 100)}%</td>
            </tr>
          )
        })}
      </tbody>
    </table>
  )
}

// ---------------------------------------------------------------------------
// Needs attention: things that slip through the cracks

function Attention() {
  const { restaurants, tasks } = useData()
  const ui = useUI()
  const open = restaurants.rows.filter((r) => ['lead', 'visited', 'mockup_sent'].includes(r.stage))
  const items: { id: string; tag: string; text: string; sub: string; run: () => void; tone: string }[] = [
    ...open
      .filter((r) => !r.next_step_date)
      .map((r) => ({ id: `ns-${r.id}`, tag: 'NO NEXT STEP', text: r.name, sub: 'Set a follow-up date', run: () => ui.openRestaurant(r), tone: 'text-amber-300' })),
    ...open
      .filter((r) => r.next_step_date && daysSince(r.updated_at) >= 14)
      .map((r) => ({ id: `q-${r.id}`, tag: `QUIET ${daysSince(r.updated_at)}D`, text: r.name, sub: 'No change in 2+ weeks', run: () => ui.openRestaurant(r), tone: 'text-sky-300' })),
    ...restaurants.rows
      .filter((r) => r.stage === 'paying' && 'intake' in r && !r.intake)
      .map((r) => ({ id: `ob-${r.id}`, tag: 'ONBOARD', text: r.name, sub: 'Paying but not onboarded', run: () => ui.openOnboarding(r), tone: 'text-indigo-300' })),
    ...restaurants.rows
      .filter((r) => r.stage === 'paying' && !Number(r.monthly_price))
      .map((r) => ({ id: `pr-${r.id}`, tag: 'NO PRICE', text: r.name, sub: 'Paying with 0 € / month', run: () => ui.openRestaurant(r), tone: 'text-red-300' })),
  ]
  const unowned = tasks.rows.filter((t) => t.status !== 'done' && !t.assignee).length

  return (
    <section className="card">
      <PanelHead title={`Needs attention · ${items.length + (unowned ? 1 : 0)}`} />
      {items.length === 0 && !unowned ? (
        <p className="py-6 text-center font-mono text-[12px] text-emerald-400">✓ NOTHING SLIPPING</p>
      ) : (
        <ul className="max-h-64 divide-y divide-zinc-900 overflow-y-auto">
          {unowned > 0 && (
            <li>
              <Link to="/tasks" className="flex items-center gap-2 py-1.5 hover:bg-zinc-900">
                <span className="w-24 shrink-0 font-mono text-[10px] text-red-300">NO OWNER</span>
                <span className="text-[13px]">{unowned} open task{unowned === 1 ? '' : 's'} without a person</span>
              </Link>
            </li>
          )}
          {items.slice(0, 20).map((i) => (
            <li key={i.id}>
              <button onClick={i.run} className="flex w-full items-center gap-2 py-1.5 text-left hover:bg-zinc-900">
                <span className={`w-24 shrink-0 font-mono text-[10px] ${i.tone}`}>{i.tag}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13px]">{i.text}</span>
                  <span className="block truncate text-[11px] text-zinc-500">{i.sub}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

// ---------------------------------------------------------------------------
// This week scoreboard

function ThisWeek({ onCopy }: { onCopy: () => void }) {
  const { me, members } = useAuth()
  const { tasks, restaurants, activity } = useData()
  const monday = mondayOf(todayIn(me?.timezone ?? 'UTC'))
  const stats = members.map((m) => ({ m, s: weekStats(m, monday, tasks.rows, restaurants.rows, activity.rows) }))
  const best = Math.max(1, ...stats.map(({ s }) => s.done + s.contacts + s.leads))
  return (
    <section className="card">
      <PanelHead
        title="This week · scoreboard"
        right={
          <button onClick={onCopy} className="font-mono text-[11px] text-zinc-500 hover:text-indigo-300">
            Copy report →
          </button>
        }
      />
      <table className="w-full font-mono text-[12px]">
        <thead>
          <tr className="text-left text-[10px] uppercase tracking-wider text-zinc-600">
            <th className="pb-1 font-medium">Who</th>
            <th className="pb-1 text-right font-medium">Done</th>
            <th className="pb-1 text-right font-medium">Contacts</th>
            <th className="pb-1 text-right font-medium">Leads</th>
          </tr>
        </thead>
        <tbody>
          {stats.map(({ m, s }) => (
            <tr key={m.email} className="border-t border-zinc-900">
              <td className="py-2">
                <div className="flex items-center gap-2">
                  <Avatar email={m.email} size="sm" />
                  <span className="font-sans text-[13px] text-zinc-200">{m.display_name.split(' ')[0]}</span>
                </div>
                <div className="mt-1 h-0.5 bg-zinc-900">
                  <div className="h-full bg-indigo-500" style={{ width: `${((s.done + s.contacts + s.leads) / best) * 100}%` }} />
                </div>
              </td>
              <td className="py-2 text-right text-zinc-100">{s.done}</td>
              <td className="py-2 text-right text-zinc-100">{s.contacts}</td>
              <td className="py-2 text-right text-zinc-100">{s.leads}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-2 text-[11px] text-zinc-600">Since Monday. Contacts = calls, visits and emails you logged on a restaurant.</p>
    </section>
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
