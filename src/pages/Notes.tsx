import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import { useData } from '../lib/data'
import { useToast } from '../lib/toast'
import { copyText } from '../lib/templates'
import { PageHeader, Spinner } from '../components/ui'
import Avatar from '../components/Avatar'
import UpgradeHint from '../components/UpgradeHint'

/**
 * Shared notes for both of you, saved live in Supabase (app_settings rows whose id starts with "note:").
 * No extra database setup needed beyond upgrade-4.
 */
type NoteValue = { title: string; body: string; pinned: boolean; by: string; at: string }
type Note = { id: string; value: NoteValue }

const TEMPLATES: { label: string; title: string; body: string }[] = [
  { label: 'Blank', title: 'Untitled', body: '' },
  {
    label: 'Call notes',
    title: 'Call with …',
    body: 'Restaurant:\nWho:\nDate:\n\nWhat they want:\n- \n\nObjections / worries:\n- \n\nNext steps:\n- [ ] \n- [ ] ',
  },
  {
    label: 'Weekly sync',
    title: 'Weekly sync',
    body: 'Wins this week:\n- \n\nNumbers (MRR / paying / pipeline):\n\nProblems:\n- \n\nDecisions:\n- \n\nTo do:\n- [ ] \n- [ ] ',
  },
  { label: 'Idea', title: 'Idea: …', body: 'The idea:\n\nWhy it could work:\n\nHow to test it cheaply:\n- [ ] ' },
]

const ago = (iso: string) => {
  const m = Math.floor((Date.now() - new Date(iso).getTime()) / 60000)
  if (m < 1) return 'just now'
  if (m < 60) return `${m}m ago`
  const h = Math.floor(m / 60)
  if (h < 24) return `${h}h ago`
  return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
}
const openTodos = (body: string) => (body.match(/\[ \]/g) ?? []).length

export default function Notes() {
  const { me, members } = useAuth()
  const { settings } = useData()
  const toast = useToast()
  const [params, setParams] = useSearchParams()
  const [q, setQ] = useState('')
  const [menu, setMenu] = useState(false)

  const notes: Note[] = settings.rows
    .filter((r) => r.id.startsWith('note:'))
    .map((r) => ({ id: r.id, value: r.value as unknown as NoteValue }))
    .sort((a, b) => Number(b.value.pinned) - Number(a.value.pinned) || (b.value.at ?? '').localeCompare(a.value.at ?? ''))
  const shown = notes.filter((n) => !q.trim() || `${n.value.title} ${n.value.body}`.toLowerCase().includes(q.toLowerCase()))
  const selId = params.get('n') ?? shown[0]?.id ?? null
  const sel = notes.find((n) => n.id === selId) ?? null

  async function create(tpl: (typeof TEMPLATES)[number]) {
    setMenu(false)
    const id = `note:${crypto.randomUUID()}`
    const value: NoteValue = { title: tpl.title, body: tpl.body, pinned: false, by: me?.email ?? '', at: new Date().toISOString() }
    if (await settings.insert({ id, value: value as unknown as Record<string, unknown> })) setParams({ n: id })
  }

  if (settings.missing) return <><PageHeader title="Notes" /><UpgradeHint what="Shared notes" file="upgrade-4-pitch.sql" /></>
  if (settings.loading) return <Spinner />

  return (
    <>
      <PageHeader
        title="Notes"
        subtitle="Shared notes for both of you. Saves by itself, updates live on both screens."
        actions={
          <div className="relative">
            <button className="btn-primary" onClick={() => setMenu((m) => !m)}>
              + New note ▾
            </button>
            {menu && (
              <div className="absolute right-0 z-20 mt-1 w-44 border border-zinc-700 bg-black">
                {TEMPLATES.map((t) => (
                  <button key={t.label} onClick={() => create(t)} className="block w-full px-3 py-2 text-left text-[13px] hover:bg-indigo-500 hover:text-black">
                    {t.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        }
      />

      <div className="grid min-h-[60vh] gap-px border border-zinc-800 bg-zinc-800 md:grid-cols-[280px_1fr]">
        <aside className="flex flex-col bg-zinc-950">
          <input className="input border-0 border-b border-zinc-800" placeholder="Search notes…" value={q} onChange={(e) => setQ(e.target.value)} />
          <ul className="max-h-[70vh] flex-1 overflow-y-auto">
            {shown.length === 0 && <li className="p-4 text-[13px] text-zinc-500">{notes.length ? 'No match.' : 'No notes yet. Press “+ New note”.'}</li>}
            {shown.map((n) => {
              const todos = openTodos(n.value.body)
              return (
                <li key={n.id}>
                  <button
                    onClick={() => setParams({ n: n.id })}
                    className={`block w-full border-b border-zinc-900 px-3 py-2.5 text-left ${n.id === selId ? 'border-l-2 border-l-indigo-500 bg-zinc-900' : 'hover:bg-zinc-900/60'}`}
                  >
                    <div className="flex items-center gap-1.5">
                      {n.value.pinned && <span className="text-[10px] text-indigo-400">★</span>}
                      <span className="min-w-0 flex-1 truncate text-[13px] font-medium">{n.value.title || 'Untitled'}</span>
                      {todos > 0 && <span className="chip bg-zinc-800 text-zinc-400">{todos} ☐</span>}
                    </div>
                    <div className="mt-0.5 truncate text-[11px] text-zinc-500">{n.value.body.split('\n').find((l) => l.trim()) || 'Empty'}</div>
                    <div className="mt-1 flex items-center gap-1.5 font-mono text-[10px] text-zinc-600">
                      <Avatar email={n.value.by} size="sm" />
                      {members.find((m) => m.email === n.value.by)?.display_name.split(' ')[0]} · {n.value.at ? ago(n.value.at) : ''}
                    </div>
                  </button>
                </li>
              )
            })}
          </ul>
        </aside>

        <div className="bg-zinc-950">
          {sel ? (
            <Editor
              key={sel.id}
              note={sel}
              onDelete={async () => {
                if (!confirm(`Delete “${sel.value.title}”?`)) return
                setParams({})
                await settings.remove(sel.id)
              }}
              onCopy={async () => {
                if (await copyText(`${sel.value.title}\n\n${sel.value.body}`)) toast('📋 Note copied')
              }}
            />
          ) : (
            <div className="flex h-full items-center justify-center p-10 text-sm text-zinc-500">Pick a note or make a new one.</div>
          )}
        </div>
      </div>
    </>
  )
}

function Editor({ note, onDelete, onCopy }: { note: Note; onDelete: () => void; onCopy: () => void }) {
  const { me, members } = useAuth()
  const { settings } = useData()
  const [title, setTitle] = useState(note.value.title)
  const [body, setBody] = useState(note.value.body)
  const [state, setState] = useState<'saved' | 'typing' | 'saving'>('saved')
  const saved = useRef({ title: note.value.title, body: note.value.body })
  const timer = useRef<number>()

  // The other person edited this note: take their version if I have no unsaved typing.
  useEffect(() => {
    const local = saved.current
    if (state === 'saved' && (note.value.title !== local.title || note.value.body !== local.body)) {
      saved.current = { title: note.value.title, body: note.value.body }
      setTitle(note.value.title)
      setBody(note.value.body)
    }
  }, [note.value.title, note.value.body]) // eslint-disable-line react-hooks/exhaustive-deps

  function change(next: { title?: string; body?: string }) {
    const t = next.title ?? title
    const b = next.body ?? body
    setTitle(t)
    setBody(b)
    setState('typing')
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(async () => {
      setState('saving')
      const value: NoteValue = { ...note.value, title: t, body: b, by: me?.email ?? note.value.by, at: new Date().toISOString() }
      await settings.update(note.id, { value: value as unknown as Record<string, unknown> })
      saved.current = { title: t, body: b }
      setState('saved')
    }, 700)
  }
  useEffect(() => () => window.clearTimeout(timer.current), [])

  const togglePin = () => settings.update(note.id, { value: { ...note.value, pinned: !note.value.pinned } as unknown as Record<string, unknown> })
  const by = members.find((m) => m.email === note.value.by)?.display_name.split(' ')[0]

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-2 border-b border-zinc-800 px-3 py-1.5 font-mono text-[11px]">
        <span className={state === 'saved' ? 'text-emerald-400' : 'text-indigo-400'}>
          {state === 'saved' ? '● SAVED' : state === 'saving' ? '◌ SAVING…' : '◌ EDITING'}
        </span>
        <span className="text-zinc-600">
          last edit {by ?? '—'} · {note.value.at ? ago(note.value.at) : ''}
        </span>
        <span className="ml-auto flex gap-px">
          <Tb onClick={togglePin}>{note.value.pinned ? '★ Pinned' : '☆ Pin'}</Tb>
          <Tb onClick={() => change({ body: `${body}${body && !body.endsWith('\n') ? '\n' : ''}- [ ] ` })}>+ ☐</Tb>
          <Tb onClick={onCopy}>Copy</Tb>
          <Tb onClick={onDelete} danger>
            Delete
          </Tb>
        </span>
      </div>
      <input
        className="w-full bg-transparent px-4 pt-4 text-xl font-semibold outline-none placeholder:text-zinc-700"
        value={title}
        placeholder="Title"
        onChange={(e) => change({ title: e.target.value })}
      />
      <textarea
        className="min-h-[50vh] w-full flex-1 resize-none bg-transparent px-4 py-3 font-mono text-[13px] leading-relaxed text-zinc-200 outline-none placeholder:text-zinc-700"
        value={body}
        placeholder={'Write anything…\nTip: "- [ ] " makes a to-do, click + ☐ to add one.'}
        onChange={(e) => change({ body: e.target.value })}
        onKeyDown={(e) => {
          // Cmd/Ctrl+Enter on a to-do line ticks it on/off.
          if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
            e.preventDefault()
            const el = e.currentTarget
            const start = body.lastIndexOf('\n', el.selectionStart - 1) + 1
            const end = body.indexOf('\n', el.selectionStart)
            const line = body.slice(start, end === -1 ? undefined : end)
            const flipped = line.includes('[ ]') ? line.replace('[ ]', '[x]') : line.replace('[x]', '[ ]')
            change({ body: body.slice(0, start) + flipped + (end === -1 ? '' : body.slice(end)) })
          }
        }}
      />
      <div className="border-t border-zinc-900 px-4 py-1.5 font-mono text-[10px] text-zinc-600">
        {body.length} chars · {openTodos(body)} open to-dos · ⌘↵ on a to-do line ticks it
      </div>
    </div>
  )
}

function Tb({ onClick, danger, children }: { onClick: () => void; danger?: boolean; children: React.ReactNode }) {
  return (
    <button onClick={onClick} className={`px-2 py-1 uppercase ${danger ? 'text-zinc-600 hover:text-red-400' : 'text-zinc-400 hover:bg-indigo-500 hover:text-black'}`}>
      {children}
    </button>
  )
}
