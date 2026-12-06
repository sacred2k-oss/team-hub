import { useData } from '../lib/data'
import { useUI } from '../lib/ui'
import { formatDate, isOverdue } from '../lib/dates'
import { SERVICES, type Intake } from '../lib/onboarding'
import type { Restaurant } from '../lib/types'
import Avatar from './Avatar'

/** Inside a restaurant: onboarding progress + checklist, or a button to start it. */
export default function OnboardingPanel({ restaurant, compact = false }: { restaurant: Restaurant; compact?: boolean }) {
  const { tasks } = useData()
  const ui = useUI()
  const list = tasks.rows
    .filter((t) => t.restaurant_id === restaurant.id)
    .sort((a, b) => Number(a.status === 'done') - Number(b.status === 'done') || (a.due_date ?? '9').localeCompare(b.due_date ?? '9'))
  const done = list.filter((t) => t.status === 'done').length
  const pct = list.length ? Math.round((done / list.length) * 100) : 0
  const intake = restaurant.intake as Partial<Intake> | null | undefined

  if (!list.length && !intake) {
    return (
      <button
        type="button"
        onClick={() => ui.openOnboarding(restaurant)}
        className="flex w-full items-center gap-3 rounded-2xl border border-dashed border-indigo-400/50 bg-indigo-500/5 p-3 text-left transition hover:bg-indigo-500/10"
      >
        <span className="text-2xl">🚀</span>
        <span className="flex-1">
          <span className="block text-sm font-medium">Onboard this client</span>
          <span className="block text-xs text-zinc-400">Ask what they want → get a to-do list made for them</span>
        </span>
        <span className="text-indigo-300">→</span>
      </button>
    )
  }

  const shown = compact ? list.filter((t) => t.status !== 'done').slice(0, 4) : list
  return (
    <div className="rounded-2xl border border-zinc-800 bg-zinc-950/40 p-3">
      <div className="mb-2 flex items-center justify-between gap-2 text-sm">
        <span className="font-medium">🚀 Onboarding</span>
        <span className="text-xs text-zinc-400">
          {done}/{list.length} done{intake?.golive ? ` · go-live ${formatDate(intake.golive)}` : ''}
        </span>
      </div>
      <div className="mb-2 h-2 overflow-hidden rounded-full bg-zinc-800">
        <div className={`h-full rounded-full transition-all ${pct === 100 ? 'bg-emerald-400' : 'bg-indigo-500'}`} style={{ width: `${Math.max(pct, 3)}%` }} />
      </div>
      {intake?.services && (
        <div className="mb-2 flex flex-wrap gap-1">
          {intake.services.map((s) => {
            const sv = SERVICES.find((x) => x.id === s)
            return sv ? (
              <span key={s} className="chip bg-zinc-800 text-zinc-300">
                {sv.emoji} {sv.label}
              </span>
            ) : null
          })}
        </div>
      )}
      <ul className={`space-y-0.5 ${compact ? '' : 'max-h-64 overflow-y-auto'}`}>
        {shown.map((t) => (
          <li key={t.id} className="flex items-center gap-2 rounded-lg px-1 py-1 text-sm hover:bg-zinc-800/40">
            <input
              type="checkbox"
              className="h-4 w-4 shrink-0 accent-[#ee7a24]"
              checked={t.status === 'done'}
              onChange={(e) => tasks.update(t.id, { status: e.target.checked ? 'done' : 'todo' })}
            />
            <button type="button" className={`min-w-0 flex-1 truncate text-left ${t.status === 'done' ? 'text-zinc-500 line-through' : ''}`} onClick={() => ui.openTask(t)}>
              {t.title.replace(`${restaurant.name} · `, '')}
            </button>
            {t.due_date && t.status !== 'done' && <span className={`shrink-0 text-[11px] ${isOverdue(t.due_date) ? 'text-red-300' : 'text-zinc-500'}`}>{formatDate(t.due_date)}</span>}
            <Avatar email={t.assignee} />
          </li>
        ))}
        {compact && list.length - done > shown.length && <li className="px-1 text-[11px] text-zinc-500">+ {list.length - done - shown.length} more</li>}
        {!shown.length && <li className="px-1 py-1 text-xs text-emerald-300">All onboarding tasks done 🎉</li>}
      </ul>
      {!compact && (
        <button type="button" className="mt-2 text-xs text-zinc-500 hover:text-zinc-300" onClick={() => ui.openOnboarding(restaurant)}>
          Ask again / add more tasks
        </button>
      )}
    </div>
  )
}
