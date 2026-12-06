import { AgendaIcon, BrushIcon, CoinsIcon, FlameIcon, FolderIcon, HomeIcon, MegaphoneIcon, NoteIcon, StoreIcon, TasksIcon } from './icons'

export const NAV = [
  { to: '/', label: 'Base', short: 'Base', Icon: HomeIcon, end: true, group: 'Camp' },
  { to: '/agenda', label: 'Agenda', short: 'Agenda', Icon: AgendaIcon, group: 'Camp' },
  { to: '/log', label: 'Campfire log', short: 'Log', Icon: FlameIcon, group: 'Camp' },
  { to: '/checkin', label: 'Weekly check-in', short: 'Check-in', Icon: NoteIcon, group: 'Camp' },
  { to: '/pipeline', label: 'Pipeline', short: 'Pipeline', Icon: StoreIcon, group: 'Hunt' },
  { to: '/money', label: 'Treasury', short: 'Treasury', Icon: CoinsIcon, group: 'Hunt' },
  { to: '/kit', label: 'Pitch kit', short: 'Kit', Icon: MegaphoneIcon, group: 'Hunt' },
  { to: '/studio', label: 'Website studio', short: 'Studio', Icon: BrushIcon, group: 'Build' },
  { to: '/tasks', label: 'Tasks', short: 'Tasks', Icon: TasksIcon, group: 'Build' },
  { to: '/projects', label: 'Projects', short: 'Projects', Icon: FolderIcon, group: 'Build' },
] as const

/** The 4 tabs always visible at the bottom on phones (the rest live under "More"). */
export const PHONE_TABS = ['/', '/agenda', '/pipeline', '/tasks']
