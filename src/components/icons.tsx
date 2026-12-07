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
export const SearchIcon = ({ className = 'h-5 w-5' }: P) => (
  <svg {...base} className={className}><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></svg>
)
export const AgendaIcon = ({ className = 'h-5 w-5' }: P) => (
  <svg {...base} className={className}><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 10h18M8 3v4M16 3v4M7 14h4M7 17h7" /></svg>
)
export const CoinsIcon = ({ className = 'h-5 w-5' }: P) => (
  <svg {...base} className={className}><ellipse cx="9" cy="7" rx="6" ry="3" /><path d="M3 7v4c0 1.7 2.7 3 6 3s6-1.3 6-3V7" /><path d="M9 14v3c0 1.7 2.7 3 6 3s6-1.3 6-3v-4c0-1.6-2.4-2.9-5.4-3" /></svg>
)
export const FlameIcon = ({ className = 'h-5 w-5' }: P) => (
  <svg {...base} className={className}><path d="M12 3c1 3.5 5 5.5 5 10a5 5 0 0 1-10 0c0-2 1-3.5 2-4.5.2 1.5 1 2.5 2 2.5 0-3-1-5 1-8z" /></svg>
)
export const MegaphoneIcon = ({ className = 'h-5 w-5' }: P) => (
  <svg {...base} className={className}><path d="M3 11v2a1 1 0 0 0 1 1h3l8 5V5L7 10H4a1 1 0 0 0-1 1z" /><path d="M7 14l1.5 5h2.5l-1-5M19 9a4 4 0 0 1 0 6" /></svg>
)
export const SoundIcon = ({ className = 'h-5 w-5' }: P) => (
  <svg {...base} className={className}><path d="M4 10v4h4l5 4V6L8 10H4z" /><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12" /></svg>
)
export const MuteIcon = ({ className = 'h-5 w-5' }: P) => (
  <svg {...base} className={className}><path d="M4 10v4h4l5 4V6L8 10H4z" /><path d="M17 9l5 6M22 9l-5 6" /></svg>
)
export const MoreIcon = ({ className = 'h-5 w-5' }: P) => (
  <svg {...base} className={className}><circle cx="5" cy="12" r="1.3" /><circle cx="12" cy="12" r="1.3" /><circle cx="19" cy="12" r="1.3" /></svg>
)
export const CopyIcon = ({ className = 'h-4 w-4' }: P) => (
  <svg {...base} className={className}><rect x="9" y="9" width="11" height="11" rx="2" /><path d="M5 15V5a1 1 0 0 1 1-1h10" /></svg>
)
export const KeyboardIcon = ({ className = 'h-5 w-5' }: P) => (
  <svg {...base} className={className}><rect x="2" y="6" width="20" height="12" rx="2" /><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10" /></svg>
)
export const BrushIcon = ({ className = 'h-5 w-5' }: P) => (
  <svg {...base} className={className}><path d="M14.5 4.5l5 5L10 19l-5 1 1-5z" /><path d="M12.5 6.5l5 5" /></svg>
)
export const UsersIcon = ({ className = 'h-5 w-5' }: P) => (
  <svg {...base} className={className}><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20c.5-3.5 3.2-5.5 6.5-5.5s6 2 6.5 5.5" /><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14.8c2 .7 3.3 2.5 3.5 5.2" /></svg>
)
export const PlayIcon = ({ className = 'h-5 w-5' }: P) => (
  <svg {...base} className={className}><rect x="3" y="4" width="18" height="13" rx="1" /><path d="M10 8.5v5l4-2.5z" /><path d="M8 21h8M12 17v4" /></svg>
)
export const ReceiptIcon = ({ className = 'h-5 w-5' }: P) => (
  <svg {...base} className={className}><path d="M6 3h12v18l-3-2-3 2-3-2-3 2V3z" /><path d="M9 8h6M9 12h6M9 16h3" /></svg>
)
export const PadIcon = ({ className = 'h-5 w-5' }: P) => (
  <svg {...base} className={className}><rect x="5" y="4" width="14" height="17" /><path d="M9 2v4M15 2v4M8 11h8M8 15h5" /></svg>
)
