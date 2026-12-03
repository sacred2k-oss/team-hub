// Small inline icons (no icon library needed).
type P = { className?: string }
const base = {
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.8,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  viewBox: '0 0 24 24',
}

export const HomeIcon = ({ className = 'h-5 w-5' }: P) => (
  <svg {...base} className={className}><path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z" /></svg>
)
export const TasksIcon = ({ className = 'h-5 w-5' }: P) => (
  <svg {...base} className={className}><rect x="3" y="4" width="5" height="16" rx="1.5" /><rect x="10" y="4" width="5" height="10" rx="1.5" /><rect x="17" y="4" width="4" height="6" rx="1.5" /></svg>
)
export const FolderIcon = ({ className = 'h-5 w-5' }: P) => (
  <svg {...base} className={className}><path d="M3 6.5A1.5 1.5 0 0 1 4.5 5H9l2 2.5h8.5A1.5 1.5 0 0 1 21 9v9.5a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 18.5z" /></svg>
)
export const StoreIcon = ({ className = 'h-5 w-5' }: P) => (
  <svg {...base} className={className}><path d="M4 9h16l-1.5-5h-13zM5 9v11h14V9M9 20v-6h6v6" /></svg>
)
export const NoteIcon = ({ className = 'h-5 w-5' }: P) => (
  <svg {...base} className={className}><path d="M6 3h9l4 4v13a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z" /><path d="M9 12h6M9 16h6M9 8h3" /></svg>
)
export const LogoutIcon = ({ className = 'h-5 w-5' }: P) => (
  <svg {...base} className={className}><path d="M15 17l5-5-5-5M20 12H9M12 21H5a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h7" /></svg>
)
export const CheckIcon = ({ className = 'h-5 w-5' }: P) => (
  <svg {...base} className={className}><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
)
export const XIcon = ({ className = 'h-5 w-5' }: P) => (
  <svg {...base} className={className}><path d="M6 6l12 12M18 6 6 18" /></svg>
)
export const PlusIcon = ({ className = 'h-5 w-5' }: P) => (
  <svg {...base} className={className}><path d="M12 5v14M5 12h14" /></svg>
)
export const CalendarIcon = ({ className = 'h-4 w-4' }: P) => (
  <svg {...base} className={className}><rect x="3.5" y="5" width="17" height="15.5" rx="2" /><path d="M3.5 10h17M8 3v4M16 3v4" /></svg>
)
export const ChevronLeft = ({ className = 'h-5 w-5' }: P) => (
  <svg {...base} className={className}><path d="M15 6l-6 6 6 6" /></svg>
)
export const ChevronRight = ({ className = 'h-5 w-5' }: P) => (
  <svg {...base} className={className}><path d="M9 6l6 6-6 6" /></svg>
)
