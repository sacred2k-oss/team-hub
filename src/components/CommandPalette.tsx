import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { useData } from '../lib/data'
import { useAuth } from '../lib/auth'
import { usePresence } from '../lib/presence'
import { useUI } from '../lib/ui'
import { setPref, usePrefs } from '../lib/prefs'
import { setAmbient } from '../lib/sound'
import { STAGES } from '../lib/types'
import { NAV } from './nav'
import { SearchIcon } from './icons'

type Item = { id: string; group: string; label: string; hint?: string; icon?: ReactNode; run: () => void }

const match = (q: string, ...fields: (string | null | undefined)[]) => {
  const hay = fields.filter(Boolean).join(' ').toLowerCase()
  return q
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .every((w) => hay.includes(w))
}

/** ⌘K / Ctrl+K: search everything and run quick actions. */
export default function CommandPalette({ onClose }: { onClose: () => void }) {
  const navigate = useNavigate()
  const { tasks, restaurants, projects, templates } = useData()
  const { me, members } = useAuth()
  const { isOnline, wave } = usePresence()
  const ui = useUI()
  const prefs = usePrefs()
  const [q, setQ] = useState('')
  const [active, setActive] = useState(0)
  const listRef = useRef<HTMLDivElement>(null)

  const items = useMemo<Item[]>(() => {
    const go = (to: string) => () => navigate(to)
    const partner = members.find((m) => m.email !== me?.email)
    const actions: Item[] = [
      { id: 'a-task', group: 'Actions', label: 'New task', hint: 'N', icon: '➕', run: () => ui.openTask({ status: 'todo' }) },
      { id: 'a-rest', group: 'Actions', label: 'New restaurant', hint: 'R', icon: '🍽️', run: () => ui.openRestaurant({ stage: 'lead' }) },
      ...(partner
        ? [{
            id: 'a-wave',
            group: 'Actions',
            label: `Wave at ${partner.display_name.split(' ')[0]}`,
            hint: isOnline(partner.email) ? 'online' : 'offline',
            icon: '👋',
            run: () => wave(partner.email),
          }]
        : []),
      {
        id: 'a-fire',
        group: 'Actions',
        label: prefs.ambient ? 'Put out the campfire sound' : 'Light the campfire sound',
        icon: '🔥',
        run: () => {
          setPref('ambient', !prefs.ambient)
          setAmbient(!prefs.ambient)
        },
      },
      { id: 'a-sound', group: 'Actions', label: prefs.sound ? 'Mute chimes' : 'Turn chimes on', icon: prefs.sound ? '🔕' : '🔔', run: () => setPref('sound', !prefs.sound) },
      { id: 'a-keys', group: 'Actions', label: 'Keyboard shortcuts', hint: '?', icon: '⌨️', run: ui.openShortcuts },
    ]
    const pages: Item[] = NAV.map((n) => ({ id: `p-${n.to}`, group: 'Go to', label: n.label, icon: <n.Icon className="h-4 w-4" />, run: go(n.to) }))

    if (!q.trim()) return [...actions, ...pages]

    const found: Item[] = [
      ...restaurants.rows
        .filter((r) => match(q, r.name, r.city, r.contact_person, r.phone, r.email, r.notes, r.next_step))
        .slice(0, 6)
        .map((r) => ({
          id: `r-${r.id}`,
          group: 'Restaurants',
          label: r.name,
          hint: [r.city, STAGES.find((s) => s.id === r.stage)?.label].filter(Boolean).join(' · '),
          icon: '🍽️',
          run: () => ui.openRestaurant(r),
        })),
      ...tasks.rows
        .filter((t) => match(q, t.title, t.description))
        .sort((a, b) => Number(a.status === 'done') - Number(b.status === 'done'))
        .slice(0, 6)
        .map((t) => ({ id: `t-${t.id}`, group: 'Tasks', label: t.title, hint: t.status === 'done' ? 'done' : t.status === 'doing' ? 'doing' : 'to do', icon: t.status === 'done' ? '✅' : '☐', run: () => ui.openTask(t) })),
      ...projects.rows
        .filter((p) => match(q, p.name, p.description))
        .slice(0, 4)
        .map((p) => ({ id: `pr-${p.id}`, group: 'Projects', label: p.name, icon: '📁', run: go(`/tasks?project=${p.id}`) })),
      ...templates.rows
        .filter((t) => match(q, t.title, t.body))
        .slice(0, 4)
        .map((t) => ({ id: `tp-${t.id}`, group: 'Pitch kit', label: t.title, icon: '📣', run: go('/kit') })),
    ]
    return [...actions.filter((a) => match(q, a.label)), ...pages.filter((p) => match(q, p.label)), ...found]
  }, [q, tasks.rows, restaurants.rows, projects.rows, templates.rows, members, me, isOnline, wave, ui, navigate, prefs])

  useEffect(() => setActive(0), [q])
  useEffect(() => {
    listRef.current?.querySelector(`[data-i="${active}"]`)?.scrollIntoView({ block: 'nearest' })
  }, [active])

  function run(i: number) {
    const item = items[i]
    if (!item) return
    onClose()
    item.run()
  }

  let lastGroup = ''
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/60 px-3 pt-[12vh] backdrop-blur-sm" onMouseDown={onClose}>
      <div
        role="dialog"
        aria-label="Command palette"
        className="w-full max-w-xl overflow-hidden rounded-2xl border border-zinc-700/70 bg-zinc-900/95 shadow-[0_30px_80px_-20px_rgba(0,0,0,0.9),0_0_40px_-10px_rgba(238,122,36,0.25)]"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-zinc-800 px-4">
          <SearchIcon className="h-5 w-5 text-zinc-500" />
          <input
            autoFocus
            className="w-full bg-transparent py-4 text-base outline-none placeholder:text-zinc-500"
            placeholder="Search restaurants, tasks, templates… or type a command"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') {
                e.preventDefault()
                setActive((a) => Math.min(items.length - 1, a + 1))
              } else if (e.key === 'ArrowUp') {
                e.preventDefault()
                setActive((a) => Math.max(0, a - 1))
              } else if (e.key === 'Enter') {
                e.preventDefault()
                run(active)
              } else if (e.key === 'Escape') onClose()
            }}
          />
          <kbd className="hidden rounded-md border border-zinc-700 px-1.5 py-0.5 text-[10px] text-zinc-500 sm:block">ESC</kbd>
        </div>
        <div ref={listRef} className="max-h-[55vh] overflow-y-auto p-2">
          {items.length === 0 && <p className="px-3 py-8 text-center text-sm text-zinc-500">Nothing found in the cave.</p>}
          {items.map((item, i) => {
            const header = item.group !== lastGroup ? item.group : null
            lastGroup = item.group
            return (
              <div key={item.id}>
                {header && <div className="px-3 pb-1 pt-3 text-[11px] font-medium uppercase tracking-wider text-zinc-500">{header}</div>}
                <button
                  data-i={i}
                  onMouseMove={() => setActive(i)}
                  onClick={() => run(i)}
                  className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm ${i === active ? 'bg-indigo-500/15 text-white' : 'text-zinc-300'}`}
                >
                  <span className="flex w-5 shrink-0 justify-center text-zinc-400">{item.icon}</span>
                  <span className="min-w-0 flex-1 truncate">{item.label}</span>
                  {item.hint && <span className="shrink-0 text-xs text-zinc-500">{item.hint}</span>}
                </button>
              </div>
            )
          })}
        </div>
        <div className="flex gap-4 border-t border-zinc-800 px-4 py-2 text-[11px] text-zinc-500">
          <span>↑↓ move</span>
          <span>↵ open</span>
          <span className="ml-auto">⌘K anywhere</span>
        </div>
      </div>
    </div>
  )
}
