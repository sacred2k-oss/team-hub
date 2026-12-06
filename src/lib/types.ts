export type TeamMember = {
  email: string
  display_name: string
  timezone: string
}

export type ProjectStatus = 'idea' | 'active' | 'paused' | 'done'
export type Project = {
  id: string
  name: string
  status: ProjectStatus
  description: string
  notes: string
  created_at: string
  updated_at: string
}

export type TaskStatus = 'todo' | 'doing' | 'done'
export type Priority = 'low' | 'medium' | 'high'
export type Task = {
  id: string
  title: string
  description: string
  assignee: string | null
  project_id: string | null
  due_date: string | null // YYYY-MM-DD
  priority: Priority
  status: TaskStatus
  position: number
  created_by: string | null
  created_at: string
  updated_at: string
  restaurant_id?: string | null // set by upgrade-3 (client onboarding)
}

export const TASK_COLUMNS: { id: TaskStatus; label: string }[] = [
  { id: 'todo', label: 'To do' },
  { id: 'doing', label: 'Doing' },
  { id: 'done', label: 'Done' },
]

export const PROJECT_STATUSES: { id: ProjectStatus; label: string; cls: string }[] = [
  { id: 'idea', label: 'Idea', cls: 'bg-zinc-700/60 text-zinc-300' },
  { id: 'active', label: 'Active', cls: 'bg-emerald-500/15 text-emerald-300' },
  { id: 'paused', label: 'Paused', cls: 'bg-amber-500/15 text-amber-300' },
  { id: 'done', label: 'Done', cls: 'bg-indigo-500/15 text-indigo-300' },
]

export const PRIORITIES: { id: Priority; label: string; dot: string }[] = [
  { id: 'low', label: 'Low', dot: 'bg-zinc-500' },
  { id: 'medium', label: 'Medium', dot: 'bg-amber-400' },
  { id: 'high', label: 'High', dot: 'bg-red-500' },
]

export type Stage = 'lead' | 'visited' | 'mockup_sent' | 'paying' | 'lost'
export type Restaurant = {
  id: string
  name: string
  city: string
  contact_person: string
  phone: string
  email: string
  stage: Stage
  monthly_price: number
  start_date: string | null
  next_step: string
  next_step_date: string | null
  notes: string
  position: number
  created_by: string | null
  created_at: string
  updated_at: string
  intake?: Record<string, unknown> | null // onboarding answers (upgrade-3)
}

export const STAGES: { id: Stage; label: string; dot: string; chip: string }[] = [
  { id: 'lead', label: 'Lead', dot: 'bg-zinc-400', chip: 'bg-zinc-700/60 text-zinc-300' },
  { id: 'visited', label: 'Visited', dot: 'bg-sky-400', chip: 'bg-sky-500/15 text-sky-300' },
  { id: 'mockup_sent', label: 'Mockup sent', dot: 'bg-amber-400', chip: 'bg-amber-500/15 text-amber-300' },
  { id: 'paying', label: 'Paying', dot: 'bg-emerald-400', chip: 'bg-emerald-500/15 text-emerald-300' },
  { id: 'lost', label: 'Lost', dot: 'bg-red-400', chip: 'bg-red-500/15 text-red-300' },
]

export type Goal = {
  id: string
  title: string
  target_count: number
  deadline: string | null
  is_active: boolean
  created_at: string
  updated_at: string
}

export type Checkin = {
  id: string
  member_email: string
  week_start: string // Monday, YYYY-MM-DD
  did: string
  next: string
  blockers: string
  created_at: string
  updated_at: string
}

export type ActivityKind =
  | 'task_created'
  | 'task_done'
  | 'restaurant_created'
  | 'stage_changed'
  | 'checkin'
  | 'call'
  | 'visit'
  | 'email'
  | 'note'
export type Activity = {
  id: string
  actor: string | null
  kind: ActivityKind
  title: string
  detail: string
  restaurant_id: string | null
  task_id: string | null
  created_at: string
}

/** Things you can log by hand on a restaurant. */
export const CONTACT_KINDS: { id: ActivityKind; label: string; emoji: string }[] = [
  { id: 'call', label: 'Call', emoji: '📞' },
  { id: 'visit', label: 'Visit', emoji: '🚶' },
  { id: 'email', label: 'Email', emoji: '✉️' },
  { id: 'note', label: 'Note', emoji: '📝' },
]

export type TemplateChannel = 'email' | 'whatsapp' | 'call' | 'other'
export type Template = {
  id: string
  title: string
  channel: TemplateChannel
  language: string
  body: string
  created_at: string
  updated_at: string
}
export const CHANNELS: { id: TemplateChannel; label: string; emoji: string }[] = [
  { id: 'email', label: 'Email', emoji: '✉️' },
  { id: 'whatsapp', label: 'WhatsApp', emoji: '💬' },
  { id: 'call', label: 'Call / in person', emoji: '🗣️' },
  { id: 'other', label: 'Other', emoji: '📄' },
]

/** Rough chance that a restaurant in each stage ends up paying (for the forecast). */
export const STAGE_ODDS: Record<Stage, number> = { lead: 0.1, visited: 0.25, mockup_sent: 0.5, paying: 1, lost: 0 }

export type SiteStatus = 'brief' | 'building' | 'review' | 'live' | 'paused'
export type SiteProject = {
  id: string
  restaurant_id: string | null
  name: string
  style: string
  brief: Record<string, unknown>
  prompt: string
  status: SiteStatus
  preview_url: string
  live_url: string
  in_portfolio: boolean
  notes: string
  created_by: string | null
  created_at: string
  updated_at: string
}
export const SITE_STATUSES: { id: SiteStatus; label: string; chip: string }[] = [
  { id: 'brief', label: 'Brief', chip: 'bg-zinc-700/60 text-zinc-300' },
  { id: 'building', label: 'Building', chip: 'bg-sky-500/15 text-sky-300' },
  { id: 'review', label: 'Customer review', chip: 'bg-amber-500/15 text-amber-300' },
  { id: 'live', label: 'Live', chip: 'bg-emerald-500/15 text-emerald-300' },
  { id: 'paused', label: 'Paused', chip: 'bg-red-500/15 text-red-300' },
]
