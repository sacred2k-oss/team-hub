import { PlayIcon, ReceiptIcon, PadIcon, AgendaIcon, BrushIcon, CoinsIcon, FlameIcon, FolderIcon, HomeIcon, MegaphoneIcon, NoteIcon, StoreIcon, TasksIcon, UsersIcon } from './icons'

/**
 * Menu, grouped by what it's for:
 *  - Team:              shared stuff for both of you
 *  - Restaurant agency: everything for the restaurant business
 *  - Projects:          your other projects (added automatically from the Projects page)
 */
export const NAV = [
  { to: '/', label: 'Base', short: 'Base', Icon: HomeIcon, end: true, group: 'Team' },
  { to: '/agenda', label: 'Agenda', short: 'Agenda', Icon: AgendaIcon, group: 'Team' },
  { to: '/tasks', label: 'All tasks', short: 'Tasks', Icon: TasksIcon, group: 'Team' },
  { to: '/notes', label: 'Notes', short: 'Notes', Icon: PadIcon, group: 'Team' },
  { to: '/log', label: 'Activity', short: 'Activity', Icon: FlameIcon, group: 'Team' },
  { to: '/checkin', label: 'Weekly check-in', short: 'Check-in', Icon: NoteIcon, group: 'Team' },
  { to: '/clients', label: 'Clients', short: 'Clients', Icon: UsersIcon, group: 'Restaurant agency' },
  { to: '/pipeline', label: 'Pipeline', short: 'Pipeline', Icon: StoreIcon, group: 'Restaurant agency' },
  { to: '/quote', label: 'Offers', short: 'Offers', Icon: ReceiptIcon, group: 'Restaurant agency' },
  { to: '/studio', label: 'Website studio', short: 'Studio', Icon: BrushIcon, group: 'Restaurant agency' },
  { to: '/kit', label: 'Pitch kit', short: 'Kit', Icon: MegaphoneIcon, group: 'Restaurant agency' },
  { to: '/money', label: 'Revenue', short: 'Revenue', Icon: CoinsIcon, group: 'Restaurant agency' },
  { to: '/pitch', label: 'Client pitch', short: 'Pitch', Icon: PlayIcon, group: 'Restaurant agency' },
  { to: '/projects', label: 'All projects', short: 'Projects', Icon: FolderIcon, group: 'Projects' },
] as const

export const NAV_GROUPS = [
  { id: 'Team', label: 'Team' },
  { id: 'Restaurant agency', label: 'Restaurant agency' },
  { id: 'Projects', label: 'Other projects' },
] as const

/** The 4 tabs always visible at the bottom on phones (the rest live under "More"). */
export const PHONE_TABS = ['/', '/agenda', '/clients', '/pipeline']

/** Projects that get their own menu link (everything except the restaurant agency, which has its own section). */
export const isAgencyProject = (name: string) => /restaurant/i.test(name)
