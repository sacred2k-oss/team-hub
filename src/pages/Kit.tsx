import { useMemo, useState, type FormEvent } from 'react'
import { useAuth } from '../lib/auth'
import { useData } from '../lib/data'
import { useToast } from '../lib/toast'
import { copyText, fillTemplate, PLACEHOLDERS } from '../lib/templates'
import { CHANNELS, type Template, type TemplateChannel } from '../lib/types'
import { PageHeader, Spinner } from '../components/ui'
import Modal from '../components/Modal'
import UpgradeHint from '../components/UpgradeHint'
import { CopyIcon, PlusIcon } from '../components/icons'

/** Reusable messages for outreach, with {{placeholders}} for each restaurant. */
export default function Kit() {
  const { me } = useAuth()
  const { templates, restaurants } = useData()
  const toast = useToast()
  const [editing, setEditing] = useState<Partial<Template> | null>(null)
  const [preview, setPreview] = useState('') // restaurant id used to fill placeholders
  const [channel, setChannel] = useState<TemplateChannel | ''>('')

  const r = restaurants.rows.find((x) => x.id === preview) ?? null
  const list = useMemo(
    () => [...templates.rows].filter((t) => !channel || t.channel === channel).sort((a, b) => a.title.localeCompare(b.title)),
    [templates.rows, channel],
  )

  if (templates.missing) {
    return (
      <>
        <PageHeader title="Pitch kit" />
        <UpgradeHint what="The Pitch kit" />
      </>
    )
  }

  return (
    <>
      <PageHeader
        title="Pitch kit"
        subtitle="Your best words, ready to send. Pick a restaurant and they fill themselves in."
        actions={
          <button className="btn-primary" onClick={() => setEditing({ channel: 'email', language: 'de', body: '' })}>
            <PlusIcon className="h-4 w-4" /> Template
          </button>
        }
      />

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <button onClick={() => setChannel('')} className={`chip px-3 py-1.5 text-sm ${!channel ? 'bg-indigo-500 text-zinc-950' : 'bg-zinc-800/80 text-zinc-300'}`}>
          All
        </button>
        {CHANNELS.map((c) => (
          <button key={c.id} onClick={() => setChannel(c.id)} className={`chip px-3 py-1.5 text-sm ${channel === c.id ? 'bg-indigo-500 text-zinc-950' : 'bg-zinc-800/80 text-zinc-300'}`}>
            {c.emoji} {c.label}
          </button>
        ))}
        <select className="select ml-auto w-full py-1.5 text-sm sm:w-64" value={preview} onChange={(e) => setPreview(e.target.value)}>
          <option value="">Preview for… (pick a restaurant)</option>
          {restaurants.rows
            .filter((x) => x.stage !== 'lost')
            .sort((a, b) => a.name.localeCompare(b.name))
            .map((x) => (
              <option key={x.id} value={x.id}>
                {x.name}
                {x.city ? ` · ${x.city}` : ''}
              </option>
            ))}
        </select>
      </div>

      {templates.loading ? (
        <Spinner />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {list.map((t) => {
            const text = fillTemplate(t.body, r, me)
            const c = CHANNELS.find((x) => x.id === t.channel)!
            return (
              <article key={t.id} className="card flex flex-col">
                <div className="mb-2 flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h2 className="truncate font-medium">{t.title}</h2>
                    <div className="mt-1 flex gap-1.5">
                      <span className="chip bg-zinc-800 text-zinc-300">
                        {c.emoji} {c.label}
                      </span>
                      <span className="chip bg-zinc-800 uppercase text-zinc-400">{t.language}</span>
                    </div>
                  </div>
                  <button className="btn-ghost shrink-0 px-2.5 py-1.5 text-xs" onClick={() => setEditing(t)}>
                    Edit
                  </button>
                </div>
                <pre className="mb-3 max-h-56 flex-1 overflow-auto whitespace-pre-wrap rounded-xl bg-zinc-950/60 p-3 font-sans text-sm leading-relaxed text-zinc-300">{text}</pre>
                <button
                  className="btn-ghost border border-zinc-800"
                  onClick={async () => {
                    if (await copyText(text)) toast('📋 Copied. Go get them.')
                  }}
                >
                  <CopyIcon /> Copy{r ? ` for ${r.name}` : ''}
                </button>
              </article>
            )
          })}
          {!list.length && <p className="text-sm text-zinc-500">No templates here yet.</p>}
        </div>
      )}

      <section className="card mt-6 text-sm">
        <h2 className="mb-2 font-medium">Placeholders</h2>
        <p className="mb-3 text-zinc-400">Write these in any template. They're replaced with the restaurant's details when you use it (also from inside a restaurant: “Pitch”).</p>
        <div className="flex flex-wrap gap-2">
          {PLACEHOLDERS.map(([k, v]) => (
            <span key={k} className="chip bg-zinc-800 px-2.5 py-1 text-zinc-300">
              <code className="text-indigo-300">{k}</code> {v}
            </span>
          ))}
        </div>
      </section>

      {editing && <TemplateModal template={editing} onClose={() => setEditing(null)} />}
    </>
  )
}

function TemplateModal({ template, onClose }: { template: Partial<Template>; onClose: () => void }) {
  const { templates } = useData()
  const [form, setForm] = useState({
    title: template.title ?? '',
    channel: template.channel ?? ('email' as TemplateChannel),
    language: template.language ?? 'de',
    body: template.body ?? '',
  })
  const [saving, setSaving] = useState(false)

  async function save(e: FormEvent) {
    e.preventDefault()
    if (!form.title.trim()) return
    setSaving(true)
    const ok = template.id ? await templates.update(template.id, form) : !!(await templates.insert(form))
    setSaving(false)
    if (ok) onClose()
  }

  return (
    <Modal
      title={template.id ? 'Edit template' : 'New template'}
      onClose={onClose}
      footer={
        <>
          {template.id && (
            <button
              type="button"
              className="btn-danger"
              onClick={async () => {
                if (confirm(`Delete "${template.title}"?`) && (await templates.remove(template.id!))) onClose()
              }}
            >
              Delete
            </button>
          )}
          <div className="flex-1" />
          <button type="button" className="btn-ghost" onClick={onClose}>Cancel</button>
          <button type="submit" form="tpl-form" className="btn-primary" disabled={saving || !form.title.trim()}>
            {saving ? 'Saving…' : 'Save'}
          </button>
        </>
      }
    >
      <form id="tpl-form" onSubmit={save} className="space-y-4">
        <div>
          <label className="label" htmlFor="tp-title">Title</label>
          <input id="tp-title" className="input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Follow-up after visit" autoFocus />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label" htmlFor="tp-ch">Channel</label>
            <select id="tp-ch" className="select" value={form.channel} onChange={(e) => setForm({ ...form, channel: e.target.value as TemplateChannel })}>
              {CHANNELS.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.emoji} {c.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="tp-lang">Language</label>
            <select id="tp-lang" className="select" value={form.language} onChange={(e) => setForm({ ...form, language: e.target.value })}>
              <option value="de">German</option>
              <option value="en">English</option>
            </select>
          </div>
        </div>
        <div>
          <label className="label" htmlFor="tp-body">Message</label>
          <textarea id="tp-body" rows={12} className="input font-mono text-sm" value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} placeholder={'Hallo {{contact}},\n\n…\n\nViele Grüße\n{{me}}'} />
          <p className="mt-1.5 text-xs text-zinc-500">Use {'{{restaurant}} {{contact}} {{city}} {{price}} {{me}}'}</p>
        </div>
      </form>
    </Modal>
  )
}
