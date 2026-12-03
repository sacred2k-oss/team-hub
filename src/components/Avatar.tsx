import { useAuth } from '../lib/auth'

const COLORS = ['bg-indigo-500', 'bg-emerald-500', 'bg-amber-500', 'bg-pink-500']

export function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join('')
}

/** Round badge with someone's initials. Each team member gets their own color. */
export default function Avatar({ email, size = 'sm' }: { email: string | null; size?: 'sm' | 'md' }) {
  const { members } = useAuth()
  const idx = members.findIndex((m) => m.email === email)
  const m = members[idx]
  const dim = size === 'sm' ? 'h-6 w-6 text-[10px]' : 'h-8 w-8 text-xs'
  if (!m) {
    return (
      <span className={`${dim} inline-flex shrink-0 items-center justify-center rounded-full border border-dashed border-zinc-600 text-zinc-500`} title="Unassigned">
        ?
      </span>
    )
  }
  return (
    <span className={`${dim} ${COLORS[idx % COLORS.length]} inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-white`} title={m.display_name}>
      {initials(m.display_name)}
    </span>
  )
}
