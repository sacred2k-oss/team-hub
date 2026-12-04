import { describe, timeAgo } from '../lib/activityText'
import { useAuth } from '../lib/auth'
import { useData } from '../lib/data'
import { useUI } from '../lib/ui'
import type { Activity } from '../lib/types'
import Avatar from './Avatar'

/** One line per log entry: avatar, "Bea moved Café Sonne: Visited → Mockup sent", time. */
export default function ActivityList({ items, compact = false }: { items: Activity[]; compact?: boolean }) {
  const { members } = useAuth()
  const { restaurants, activity } = useData()
  const ui = useUI()
  const { me } = useAuth()
  return (
    <ul className="space-y-0.5">
      {items.map((a) => {
        const who = members.find((m) => m.email === a.actor)?.display_name.split(' ')[0] ?? 'Someone'
        const { emoji, text } = describe(a)
        const r = a.restaurant_id ? restaurants.rows.find((x) => x.id === a.restaurant_id) : null
        const chat = a.kind === 'note' && !a.restaurant_id
        return (
          <li key={a.id} className="group flex items-start gap-3 rounded-xl px-2 py-2 hover:bg-zinc-800/40">
            <span className="relative mt-0.5">
              <Avatar email={a.actor} size={compact ? 'sm' : 'md'} />
              <span className="absolute -bottom-1 -right-1.5 text-xs">{emoji}</span>
            </span>
            <div className="min-w-0 flex-1">
              <p className={`text-sm leading-snug ${compact ? 'line-clamp-2' : ''}`}>
                <span className="font-medium text-zinc-100">{who}</span>{' '}
                {chat ? <span className="text-zinc-200">“{text}”</span> : <span className="text-zinc-300">{text}</span>}
              </p>
              <div className="mt-0.5 flex items-center gap-2 text-[11px] text-zinc-500">
                <span title={new Date(a.created_at).toLocaleString()}>{timeAgo(a.created_at)}</span>
                {r && (
                  <button className="text-indigo-300/80 hover:text-indigo-200" onClick={() => ui.openRestaurant(r)}>
                    open {r.name} →
                  </button>
                )}
                {!compact && a.actor === me?.email && ['call', 'visit', 'email', 'note'].includes(a.kind) && (
                  <button className="hidden text-zinc-600 hover:text-red-300 group-hover:inline" onClick={() => activity.remove(a.id)}>
                    delete
                  </button>
                )}
              </div>
            </div>
          </li>
        )
      })}
    </ul>
  )
}
