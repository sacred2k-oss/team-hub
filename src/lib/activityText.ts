import { STAGES, type Activity } from './types'

const stageLabel = (id: string) => STAGES.find((s) => s.id === id)?.label ?? id

/** Turns a log entry into a short sentence (without the person's name). */
export function describe(a: Activity): { emoji: string; text: string } {
  switch (a.kind) {
    case 'task_created':
      return { emoji: '🪵', text: `added task “${a.title}”` }
    case 'task_done':
      return { emoji: '✅', text: `finished “${a.title}”` }
    case 'restaurant_created':
      return { emoji: '🍽️', text: `added ${a.title} to the pipeline` }
    case 'stage_changed': {
      const [from, to] = a.detail.split('>')
      if (to === 'paying') return { emoji: '🏆', text: `signed ${a.title}! (${stageLabel(from)} → Paying)` }
      if (to === 'lost') return { emoji: '💨', text: `marked ${a.title} as lost` }
      return { emoji: '➡️', text: `moved ${a.title}: ${stageLabel(from)} → ${stageLabel(to)}` }
    }
    case 'checkin':
      return { emoji: '📝', text: 'posted the weekly check-in' }
    case 'call':
      return { emoji: '📞', text: `called ${a.title}${a.detail ? `: ${a.detail}` : ''}` }
    case 'visit':
      return { emoji: '🚶', text: `visited ${a.title}${a.detail ? `: ${a.detail}` : ''}` }
    case 'email':
      return { emoji: '✉️', text: `emailed ${a.title}${a.detail ? `: ${a.detail}` : ''}` }
    case 'note':
      return a.restaurant_id
        ? { emoji: '📌', text: `noted on ${a.title}: ${a.detail}` }
        : { emoji: '💬', text: a.detail || a.title }
    default:
      return { emoji: '•', text: a.title }
  }
}

export const SALES_KINDS = ['restaurant_created', 'stage_changed', 'call', 'visit', 'email'] as const

export function timeAgo(iso: string) {
  const s = (Date.now() - new Date(iso).getTime()) / 1000
  if (s < 60) return 'just now'
  if (s < 3600) return `${Math.floor(s / 60)} min ago`
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`
  const d = Math.floor(s / 86400)
  return d === 1 ? 'yesterday' : `${d} days ago`
}
