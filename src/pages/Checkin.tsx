import { useEffect, useMemo, useState } from 'react'
import { useAuth } from '../lib/auth'
import { useData } from '../lib/data'
import { addDays, formatWeek, mondayOf, todayIn, weekNumber } from '../lib/dates'
import type { Checkin as CheckinRow, TeamMember } from '../lib/types'
import { PageHeader, Spinner } from '../components/ui'
import { ChevronLeft, ChevronRight } from '../components/icons'
import Avatar from '../components/Avatar'
import { streak } from '../lib/streak'

const FIELDS = [
  { key: 'did', label: 'What I did', placeholder: 'Visited 3 restaurants in Mitte, finished the website template…' },
  { key: 'next', label: "What I'll do next", placeholder: 'Send mockups to Café Sonne and Pho Hanoi…' },
  { key: 'blockers', label: "What's blocking me", placeholder: 'Waiting for NFC card samples…' },
] as const
type Field = (typeof FIELDS)[number]['key']
type Draft = Record<Field, string>

export default function Checkin() {
  const { me, members } = useAuth()
  const { checkins } = useData()
  const thisWeek = mondayOf(todayIn(me?.timezone ?? Intl.DateTimeFormat().resolvedOptions().timeZone))
  const [week, setWeek] = useState(thisWeek)

  // Me first, then my partner.
  const ordered = [...members].sort((a, b) => (a.email === me?.email ? -1 : b.email === me?.email ? 1 : 0))
  const entryFor = (email: string, w: string) => checkins.rows.find((c) => c.member_email === email && c.week_start === w)

  // Weeks that have at least one check-in, newest first (for the history list).
  const pastWeeks = useMemo(
    () => [...new Set(checkins.rows.map((c) => c.week_start))].sort().reverse(),
    [checkins.rows],
  )

  return (
    <>
      <PageHeader title="Weekly check-in" subtitle="What you did, what's next, what's blocking you." />
      <div className="-mt-2 mb-4 flex flex-wrap gap-2">
        {ordered.map((m) => {
          const n = streak(checkins.rows, [m.email], me?.timezone ?? m.timezone)
          return (
            <span key={m.email} className={`chip px-3 py-1.5 text-sm ${n ? 'bg-indigo-500/15 text-indigo-200' : 'bg-zinc-800 text-zinc-400'}`}>
              <Avatar email={m.email} /> {m.display_name.split(' ')[0]}: 🔥 {n} {n === 1 ? 'week' : 'weeks'} in a row
            </span>
          )
        })}
      </div>

      <div className="mb-5 flex items-center justify-between gap-2 rounded-2xl border border-zinc-800 bg-zinc-900/40 p-1.5">
        <button className="btn-ghost p-2" onClick={() => setWeek(addDays(week, -7))} aria-label="Previous week">
          <ChevronLeft />
        </button>
        <div className="text-center">
          <div className="text-sm font-semibold">
            Week {weekNumber(week)}
            {week === thisWeek && <span className="ml-2 chip bg-indigo-500/20 text-indigo-300">This week</span>}
          </div>
          <div className="text-xs text-zinc-400">{formatWeek(week)}</div>
        </div>
        <button className="btn-ghost p-2" onClick={() => setWeek(addDays(week, 7))} disabled={week >= thisWeek} aria-label="Next week">
          <ChevronRight />
        </button>
      </div>

      {checkins.loading ? (
        <Spinner />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {ordered.map((m) =>
            m.email === me?.email ? (
              <MyCheckin key={`${m.email}-${week}`} member={m} week={week} entry={entryFor(m.email, week)} />
            ) : (
              <TheirCheckin
                key={m.email}
                member={m}
                entry={entryFor(m.email, week)}
                latestWeek={pastWeeks.find((w) => w < week && entryFor(m.email, w))}
                onGoTo={setWeek}
              />
            ),
          )}
        </div>
      )}

      {pastWeeks.length > 0 && (
        <section className="mt-8">
          <h2 className="mb-2 text-sm font-medium text-zinc-400">History</h2>
          <div className="flex flex-wrap gap-2">
            {pastWeeks.map((w) => (
              <button
                key={w}
                onClick={() => setWeek(w)}
                className={`chip px-3 py-1.5 text-sm ${w === week ? 'bg-indigo-500 text-white' : 'bg-zinc-800 text-zinc-300 hover:bg-zinc-700'}`}
              >
                Week {weekNumber(w)}
                <span className="text-xs opacity-60">
                  {ordered.filter((m) => entryFor(m.email, w)).length}/{ordered.length}
                </span>
              </button>
            ))}
          </div>
        </section>
      )}
    </>
  )
}

function CardHeader({ member, entry, extra }: { member: TeamMember; entry?: CheckinRow; extra?: string }) {
  return (
    <div className="mb-4 flex items-center gap-3">
      <Avatar email={member.email} size="md" />
      <div className="min-w-0 flex-1">
        <div className="font-medium">{member.display_name}</div>
        <div className="text-xs text-zinc-500">
          {entry ? `Updated ${timeAgo(entry.updated_at)}` : 'Not written yet'}
          {extra}
        </div>
      </div>
    </div>
  )
}

function MyCheckin({ member, week, entry }: { member: TeamMember; week: string; entry?: CheckinRow }) {
  const { checkins } = useData()
  const fromEntry = (): Draft => ({ did: entry?.did ?? '', next: entry?.next ?? '', blockers: entry?.blockers ?? '' })
  const [draft, setDraft] = useState<Draft>(fromEntry)
  const [saving, setSaving] = useState(false)
  const [savedAt, setSavedAt] = useState<number | null>(null)

  const dirty = FIELDS.some((f) => draft[f.key] !== (entry?.[f.key] ?? ''))

  // If I edited on another device, pull that in — but never overwrite unsaved typing.
  useEffect(() => {
    if (!dirty) setDraft(fromEntry())
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entry?.updated_at])

  // Warn before closing the tab with unsaved text.
  useEffect(() => {
    if (!dirty) return
    const h = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', h)
    return () => window.removeEventListener('beforeunload', h)
  }, [dirty])

  async function save() {
    setSaving(true)
    const ok = entry
      ? await checkins.update(entry.id, draft)
      : !!(await checkins.insert({ ...draft, member_email: member.email, week_start: week }))
    setSaving(false)
    if (ok) setSavedAt(Date.now())
  }

  return (
    <section className="card border-indigo-500/30">
      <CardHeader member={member} entry={entry} extra=" · you" />
      <div className="space-y-4">
        {FIELDS.map((f) => (
          <div key={f.key}>
            <label className="label" htmlFor={`ci-${f.key}`}>{f.label}</label>
            <textarea
              id={`ci-${f.key}`}
              rows={4}
              className="input"
              placeholder={f.placeholder}
              value={draft[f.key]}
              onChange={(e) => setDraft({ ...draft, [f.key]: e.target.value })}
            />
          </div>
        ))}
      </div>
      <div className="mt-4 flex items-center justify-end gap-3">
        <span className="text-xs text-zinc-500">
          {dirty ? 'Unsaved changes' : savedAt ? 'Saved ✓' : ''}
        </span>
        <button className="btn-primary" onClick={save} disabled={saving || !dirty}>
          {saving ? 'Saving…' : entry ? 'Save' : 'Post check-in'}
        </button>
      </div>
    </section>
  )
}

function TheirCheckin({
  member,
  entry,
  latestWeek,
  onGoTo,
}: {
  member: TeamMember
  entry?: CheckinRow
  latestWeek?: string
  onGoTo: (w: string) => void
}) {
  return (
    <section className="card">
      <CardHeader member={member} entry={entry} />
      {entry ? (
        <div className="space-y-4">
          {FIELDS.map((f) => (
            <div key={f.key}>
              <div className="label">{f.label}</div>
              <p className={`whitespace-pre-wrap rounded-xl bg-zinc-950/60 px-3.5 py-2.5 text-sm leading-relaxed ${entry[f.key] ? 'text-zinc-200' : 'text-zinc-600'} ${f.key === 'blockers' && entry.blockers.trim() ? 'border border-amber-500/30' : ''}`}>
                {entry[f.key] || '—'}
              </p>
            </div>
          ))}
        </div>
      ) : (
        <div className="rounded-xl border border-dashed border-zinc-800 p-6 text-center text-sm text-zinc-500">
          {member.display_name.split(' ')[0]} hasn't written this week's check-in yet.
          {latestWeek && (
            <button className="mt-2 block w-full text-indigo-300 hover:underline" onClick={() => onGoTo(latestWeek)}>
              See their latest (week {weekNumber(latestWeek)}) →
            </button>
          )}
        </div>
      )}
    </section>
  )
}

function timeAgo(iso: string) {
  const s = (Date.now() - new Date(iso).getTime()) / 1000
  if (s < 60) return 'just now'
  if (s < 3600) return `${Math.floor(s / 60)} min ago`
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`
  const d = Math.floor(s / 86400)
  return d === 1 ? 'yesterday' : `${d} days ago`
}
