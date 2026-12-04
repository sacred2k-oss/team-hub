import { useState } from 'react'
import { useAuth } from '../lib/auth'
import { useData } from '../lib/data'
import { useToast } from '../lib/toast'
import { chime } from '../lib/sound'
import { copyText, fillTemplate, whatsappLink } from '../lib/templates'
import { CHANNELS, CONTACT_KINDS, type ActivityKind, type Restaurant } from '../lib/types'
import ActivityList from './ActivityList'
import { CopyIcon } from './icons'

/** Pitch (templates) + contact log, shown inside an existing restaurant. */
export default function RestaurantExtras({ restaurant }: { restaurant: Restaurant }) {
  const { activity, templates, log } = useData()
  const { me } = useAuth()
  const toast = useToast()
  const [tab, setTab] = useState<'log' | 'pitch'>('log')
  const [kind, setKind] = useState<ActivityKind>('call')
  const [text, setText] = useState('')
  const [tplId, setTplId] = useState('')
  const [draft, setDraft] = useState('')

  const history = activity.rows
    .filter((a) => a.restaurant_id === restaurant.id)
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
  const lastTouch = history.find((a) => ['call', 'visit', 'email', 'note'].includes(a.kind))

  function pick(id: string) {
    setTplId(id)
    const t = templates.rows.find((x) => x.id === id)
    setDraft(t ? fillTemplate(t.body, restaurant, me) : '')
  }

  async function addLog() {
    if (!text.trim() && kind === 'note') return
    chime('click')
    const ok = await log(kind, restaurant.name, { detail: text.trim(), restaurant_id: restaurant.id })
    if (ok) {
      setText('')
      toast('Logged ✓')
    }
  }

  if (activity.missing) {
    return <p className="mt-4 rounded-xl border border-zinc-800 p-3 text-xs text-zinc-500">Contact log & pitch templates appear here after the database upgrade (supabase/upgrade-1-features.sql).</p>
  }

  const tpl = templates.rows.find((x) => x.id === tplId)
  const subject = tpl?.title ? `${restaurant.name}: ${tpl.title}` : restaurant.name

  return (
    <div className="mt-5 rounded-2xl border border-zinc-800 bg-zinc-950/40">
      <div className="flex border-b border-zinc-800 p-1">
        {(['log', 'pitch'] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`flex-1 rounded-xl py-2 text-sm transition ${tab === t ? 'bg-zinc-800 text-white' : 'text-zinc-400 hover:text-zinc-200'}`}
          >
            {t === 'log' ? `📒 Contact log${history.length ? ` · ${history.length}` : ''}` : '📣 Pitch'}
          </button>
        ))}
      </div>

      {tab === 'log' ? (
        <div className="p-3">
          {lastTouch && <p className="mb-2 text-xs text-zinc-500">Last contact: {new Date(lastTouch.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</p>}
          <div className="mb-2 flex gap-1.5">
            {CONTACT_KINDS.map((k) => (
              <button
                key={k.id}
                type="button"
                onClick={() => setKind(k.id)}
                className={`flex-1 rounded-xl border px-2 py-2 text-xs transition ${kind === k.id ? 'border-indigo-400 bg-indigo-500/15 text-white' : 'border-zinc-800 text-zinc-400'}`}
              >
                {k.emoji} {k.label}
              </button>
            ))}
          </div>
          <div className="flex gap-2">
            <input
              className="input flex-1 py-2 text-sm"
              placeholder={kind === 'call' ? 'Owner is interested, call back Friday…' : kind === 'visit' ? 'Talked to the manager…' : 'What happened?'}
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault()
                  void addLog()
                }
              }}
            />
            <button type="button" className="btn-primary shrink-0 px-3 py-2" onClick={addLog}>
              Log
            </button>
          </div>
          <div className="mt-3 max-h-64 overflow-y-auto">
            {history.length ? <ActivityList items={history} compact /> : <p className="py-3 text-center text-xs text-zinc-500">No history yet.</p>}
          </div>
        </div>
      ) : (
        <div className="space-y-3 p-3">
          <select className="select text-sm" value={tplId} onChange={(e) => pick(e.target.value)}>
            <option value="">Choose a template…</option>
            {CHANNELS.map((c) => {
              const list = templates.rows.filter((t) => t.channel === c.id)
              return list.length ? (
                <optgroup key={c.id} label={`${c.emoji} ${c.label}`}>
                  {list.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.title} ({t.language.toUpperCase()})
                    </option>
                  ))}
                </optgroup>
              ) : null
            })}
          </select>
          {tplId && (
            <>
              <textarea rows={9} className="input text-sm leading-relaxed" value={draft} onChange={(e) => setDraft(e.target.value)} />
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  className="btn-ghost border border-zinc-800"
                  onClick={async () => {
                    if (await copyText(draft)) toast('📋 Copied')
                  }}
                >
                  <CopyIcon /> Copy
                </button>
                <a
                  className={`btn-ghost border border-zinc-800 ${restaurant.email ? '' : 'pointer-events-none opacity-40'}`}
                  href={restaurant.email ? `mailto:${restaurant.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(draft)}` : undefined}
                  onClick={() => log('email', restaurant.name, { detail: `Sent “${tpl?.title}”`, restaurant_id: restaurant.id })}
                >
                  ✉️ Email
                </a>
                <a
                  className={`btn-ghost border border-zinc-800 ${restaurant.phone ? '' : 'pointer-events-none opacity-40'}`}
                  href={restaurant.phone ? whatsappLink(restaurant.phone, draft) : undefined}
                  target="_blank"
                  rel="noreferrer"
                  onClick={() => log('note', restaurant.name, { detail: `WhatsApp: “${tpl?.title}”`, restaurant_id: restaurant.id })}
                >
                  💬 WhatsApp
                </a>
              </div>
              <p className="text-[11px] text-zinc-500">Email and WhatsApp open your own app with the text ready, and add an entry to the contact log.</p>
            </>
          )}
          {!templates.rows.length && <p className="text-xs text-zinc-500">No templates yet. Add some in the Pitch kit.</p>}
        </div>
      )}
    </div>
  )
}
