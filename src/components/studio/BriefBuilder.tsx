import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { useData } from '../../lib/data'
import { useToast } from '../../lib/toast'
import { copyText } from '../../lib/templates'
import { chime } from '../../lib/sound'
import { FONT_CHOICES, SITE_STYLES, styleById } from '../../lib/siteStyles'
import { applyStyle, buildPrompt, defaultBrief, FEATURES, fromRestaurant, SECTIONS, TARGETS, type Brief } from '../../lib/sitePrompt'
import DemoSite from '../DemoSite'
import ScaledFrame from '../ScaledFrame'
import { CopyIcon } from '../icons'

export const DRAFT_KEY = 'batcave-brief'

export function loadDraft(): Brief {
  try {
    const raw = localStorage.getItem(DRAFT_KEY)
    if (raw) return { ...defaultBrief(), ...JSON.parse(raw) }
  } catch {
    /* ignore */
  }
  return defaultBrief()
}

/** Fill in the blanks → get a ready-to-paste prompt for an AI website builder. */
export default function BriefBuilder({ projectId, onSaved }: { projectId: string | null; onSaved: (id: string) => void }) {
  const { restaurants, sites } = useData()
  const toast = useToast()
  const navigate = useNavigate()
  const project = projectId ? sites.rows.find((s) => s.id === projectId) : null
  const [b, setB] = useState<Brief>(() => (project ? { ...defaultBrief(), ...(project.brief as Partial<Brief>) } : loadDraft()))
  const [view, setView] = useState<'prompt' | 'preview'>('preview')
  const [saving, setSaving] = useState(false)

  // Opening a saved project after the data arrived.
  useEffect(() => {
    if (project) setB({ ...defaultBrief(), ...(project.brief as Partial<Brief>) })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [project?.id])

  // Keep the draft on this device so nothing gets lost.
  useEffect(() => {
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(b))
    } catch {
      /* private mode */
    }
  }, [b])

  const prompt = useMemo(() => buildPrompt(b), [b])
  const set = <K extends keyof Brief>(k: K, v: Brief[K]) => setB((x) => ({ ...x, [k]: v }))
  const toggle = (k: 'sections' | 'features', id: string) =>
    setB((x) => {
      if (x[k].includes(id)) return { ...x, [k]: x[k].filter((i) => i !== id) }
      if (k === 'sections') return { ...x, sections: SECTIONS.map((s) => s.id).filter((s) => s === id || x.sections.includes(s)) }
      return { ...x, [k]: [...x[k], id] }
    })
  const style = styleById(b.styleId)

  async function copy() {
    if (await copyText(prompt)) {
      chime('click')
      toast('📋 Prompt copied. Paste it into Claude / Lovable / v0.')
    }
  }

  function download() {
    const blob = new Blob([prompt], { type: 'text/markdown' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `${(b.name || 'website').toLowerCase().replace(/[^a-z0-9]+/g, '-')}-prompt.md`
    a.click()
    URL.revokeObjectURL(a.href)
  }

  async function save() {
    setSaving(true)
    const values = { name: `${b.name.trim() || 'Untitled'} website`, restaurant_id: b.restaurantId || null, style: b.styleId, brief: b as unknown as Record<string, unknown>, prompt }
    if (project) {
      if (await sites.update(project.id, values)) toast('Saved ✓')
    } else {
      const row = await sites.insert(values)
      if (row) {
        toast('💾 Saved to Projects')
        onSaved(row.id)
      }
    }
    setSaving(false)
  }

  const previewQuery = new URLSearchParams({ brief: '1' }).toString()

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
      {/* ---------------- Form ---------------- */}
      <div className="space-y-4">
        {project && (
          <div className="card flex items-center justify-between gap-3 border-indigo-500/40 py-3 text-sm">
            <span>
              Editing project <b>{project.name}</b>
            </span>
            <button className="btn-ghost px-2 py-1 text-xs" onClick={() => navigate('/studio?tab=builder')}>
              Start a new one
            </button>
          </div>
        )}

        <Block n={1} title="The restaurant">
          <select
            className="select mb-3"
            value={b.restaurantId}
            onChange={(e) => {
              const r = restaurants.rows.find((x) => x.id === e.target.value)
              setB((x) => (r ? fromRestaurant(x, r) : { ...x, restaurantId: '' }))
            }}
          >
            <option value="">Pick from the pipeline… (or type below)</option>
            {[...restaurants.rows]
              .sort((a, b) => a.name.localeCompare(b.name))
              .map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                  {r.city ? ` · ${r.city}` : ''}
                </option>
              ))}
          </select>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Name" v={b.name} on={(v) => set('name', v)} ph="Trattoria da Marco" />
            <Field label="Cuisine" v={b.cuisine} on={(v) => set('cuisine', v)} ph="Italian" />
            <Field label="City" v={b.city} on={(v) => set('city', v)} ph="Berlin" />
            <Field label="Address" v={b.address} on={(v) => set('address', v)} ph="Hauptstraße 12" />
            <Field label="Phone" v={b.phone} on={(v) => set('phone', v)} ph="+49 30 123456" />
            <Field label="Email" v={b.email} on={(v) => set('email', v)} ph="info@…" />
          </div>
          <div className="mt-3">
            <span className="label">Price level</span>
            <Chips options={(['€', '€€', '€€€', '€€€€'] as const).map((p) => ({ id: p, label: p }))} value={[b.priceLevel]} onPick={(id) => set('priceLevel', id as Brief['priceLevel'])} />
          </div>
        </Block>

        <Block n={2} title="Style">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {SITE_STYLES.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setB((x) => applyStyle(x, s.id))}
                className={`rounded-xl border p-2.5 text-left transition ${b.styleId === s.id ? 'border-indigo-400 bg-indigo-500/10' : 'border-zinc-800 hover:border-zinc-600'}`}
              >
                <div className="mb-2 flex h-7 overflow-hidden rounded-md">
                  {[s.colors.bg, s.colors.surface, s.colors.primary, s.colors.accent, s.colors.text].map((c, i) => (
                    <span key={i} className="flex-1" style={{ background: c }} />
                  ))}
                </div>
                <div className="text-sm font-medium">{s.name}</div>
                <div className="truncate text-[11px] text-zinc-500">{s.fonts.heading}</div>
              </button>
            ))}
          </div>
          <p className="mt-2 text-xs text-zinc-500">{style.short} Good for: {style.goodFor}.</p>

          <div className="mt-4 grid grid-cols-2 gap-3">
            <div>
              <label className="label">Heading font</label>
              <select className="select" value={b.headingFont} onChange={(e) => set('headingFont', e.target.value)}>
                {FONT_CHOICES.map((f) => (
                  <option key={f}>{f}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Body font</label>
              <select className="select" value={b.bodyFont} onChange={(e) => set('bodyFont', e.target.value)}>
                {FONT_CHOICES.map((f) => (
                  <option key={f}>{f}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="mt-3">
            <span className="label">Colors</span>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
              {(Object.keys(b.colors) as (keyof Brief['colors'])[]).map((k) => (
                <label key={k} className="flex flex-col items-center gap-1 rounded-xl border border-zinc-800 p-2 text-[11px] text-zinc-400">
                  <input
                    type="color"
                    value={b.colors[k]}
                    onChange={(e) => set('colors', { ...b.colors, [k]: e.target.value })}
                    className="h-8 w-full cursor-pointer rounded-md border-0 bg-transparent"
                  />
                  {k}
                </label>
              ))}
            </div>
          </div>
          <div className="mt-3">
            <Field label="Extra mood words (optional)" v={b.mood} on={(v) => set('mood', v)} ph="romantic, gold details, like a Paris bistro" />
          </div>
        </Block>

        <Block n={3} title="Content">
          <Field label="Tagline" v={b.tagline} on={(v) => set('tagline', v)} ph="Come hungry, leave happy." />
          <Area label="Their story" v={b.story} on={(v) => set('story', v)} rows={3} ph="Family-run since 1998, fresh pasta every morning…" />
          <Area label="Signature dishes" v={b.dishes} on={(v) => set('dishes', v)} rows={4} ph={'Orecchiette | cime di rapa, chili | 14,50\nPizza Diavola | spicy salami, basil | 13'} hint="One per line: dish | description | price" />
          <Area label="Opening hours" v={b.hours} on={(v) => set('hours', v)} rows={3} />
        </Block>

        <Block n={4} title="Sections">
          <div className="grid gap-1.5 sm:grid-cols-2">
            {SECTIONS.map((s) => (
              <Check key={s.id} on={b.sections.includes(s.id)} toggle={() => toggle('sections', s.id)} label={s.label} hint={s.hint} />
            ))}
          </div>
        </Block>

        <Block n={5} title="Features & booking">
          <div className="grid gap-1.5">
            {FEATURES.map((f) => (
              <Check key={f.id} on={b.features.includes(f.id)} toggle={() => toggle('features', f.id)} label={f.label} />
            ))}
          </div>
          <div className="mt-4">
            <span className="label">Table reservations</span>
            <Chips
              options={[
                { id: 'form', label: 'Simple form' },
                { id: 'external', label: 'Booking link' },
                { id: 'phone', label: 'By phone' },
                { id: 'none', label: 'No bookings' },
              ]}
              value={[b.reservation]}
              onPick={(id) => set('reservation', id as Brief['reservation'])}
            />
            {b.reservation === 'external' && <div className="mt-2"><Field label="Booking link (TheFork, OpenTable, Quandoo…)" v={b.reservationUrl} on={(v) => set('reservationUrl', v)} ph="https://…" /></div>}
          </div>
          <div className="mt-3 grid grid-cols-2 gap-3">
            <Field label="Online ordering link" v={b.orderUrl} on={(v) => set('orderUrl', v)} ph="Lieferando / Wolt…" />
            <Field label="Instagram" v={b.instagram} on={(v) => set('instagram', v)} ph="@restaurant" />
          </div>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <div>
              <span className="label">Language</span>
              <Chips options={[{ id: 'de', label: 'DE' }, { id: 'de-en', label: 'DE + EN' }, { id: 'en', label: 'EN' }]} value={[b.languages]} onPick={(id) => set('languages', id as Brief['languages'])} />
            </div>
            <div>
              <span className="label">Photos</span>
              <Chips options={[{ id: 'placeholders', label: 'Placeholders' }, { id: 'client', label: 'Their own' }]} value={[b.photos]} onPick={(id) => set('photos', id as Brief['photos'])} />
            </div>
          </div>
        </Block>

        <Block n={6} title="Build it with">
          <div className="grid gap-2 sm:grid-cols-3">
            {TARGETS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => set('target', t.id)}
                className={`rounded-xl border p-3 text-left text-sm transition ${b.target === t.id ? 'border-indigo-400 bg-indigo-500/10' : 'border-zinc-800 hover:border-zinc-600'}`}
              >
                <div className="font-medium">{t.label}</div>
                <div className="mt-1 text-[11px] leading-snug text-zinc-500">{t.hint}</div>
              </button>
            ))}
          </div>
        </Block>

        <Block n={7} title="What else did the customer say?">
          <Area label="" v={b.notes} on={(v) => set('notes', v)} rows={3} ph="Wants a big photo of the terrace, hates pink, mention the lunch menu 9,90 €…" />
        </Block>

        <button
          className="btn-ghost w-full border border-zinc-800 text-xs text-zinc-500"
          onClick={() => {
            if (confirm('Clear the form and start fresh?')) setB(defaultBrief(b.styleId))
          }}
        >
          Reset form
        </button>
      </div>

      {/* ---------------- Output ---------------- */}
      <div className="lg:sticky lg:top-6 lg:self-start">
        <div className="card p-0">
          <div className="flex items-center gap-1 border-b border-zinc-800 p-1.5">
            {(['preview', 'prompt'] as const).map((v) => (
              <button key={v} onClick={() => setView(v)} className={`flex-1 rounded-xl py-2 text-sm ${view === v ? 'bg-zinc-800 text-white' : 'text-zinc-400 hover:text-zinc-200'}`}>
                {v === 'preview' ? '👀 Look' : `✨ Prompt · ${prompt.length.toLocaleString()} chars`}
              </button>
            ))}
          </div>
          {view === 'preview' ? (
            <div className="overflow-hidden rounded-b-2xl">
              <ScaledFrame width={1200} height={520} scroll>
                <DemoSite style={style} content={{ name: b.name, city: b.city, cuisine: b.cuisine, tagline: b.tagline, story: b.story, colors: b.colors, headingFont: b.headingFont, bodyFont: b.bodyFont }} />
              </ScaledFrame>
            </div>
          ) : (
            <pre className="max-h-[520px] overflow-auto whitespace-pre-wrap p-4 font-mono text-xs leading-relaxed text-zinc-300">{prompt}</pre>
          )}
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <button className="btn-primary col-span-2 py-3 text-base" onClick={copy}>
            <CopyIcon className="h-5 w-5" /> Copy prompt
          </button>
          <button className="btn-ghost border border-zinc-800" onClick={download}>
            ⬇️ Download .md
          </button>
          <a className="btn-ghost border border-zinc-800" href={`#/studio/preview/${b.styleId}?${previewQuery}`} target="_blank" rel="noreferrer">
            📱 Show customer
          </a>
          {!sites.missing && (
            <button className="btn-ghost col-span-2 border border-zinc-800" onClick={save} disabled={saving}>
              {saving ? 'Saving…' : project ? '💾 Save changes' : '💾 Save as project'}
            </button>
          )}
        </div>
        <p className="mt-2 text-[11px] leading-relaxed text-zinc-500">
          The look preview uses emoji instead of photos. The real site gets real food photos. The prompt includes the German must-haves (Impressum, Datenschutz, no cookie banner, self-hosted fonts).
        </p>
      </div>
    </div>
  )
}

// ---------- little form helpers ----------
function Block({ n, title, children }: { n: number; title: string; children: ReactNode }) {
  return (
    <section className="card">
      <h2 className="mb-3 flex items-center gap-2 font-medium">
        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-indigo-500/20 text-xs text-indigo-300">{n}</span>
        {title}
      </h2>
      {children}
    </section>
  )
}
function Field({ label, v, on, ph }: { label: string; v: string; on: (v: string) => void; ph?: string }) {
  return (
    <label className="block">
      {label && <span className="label">{label}</span>}
      <input className="input" value={v} placeholder={ph} onChange={(e) => on(e.target.value)} />
    </label>
  )
}
function Area({ label, v, on, rows, ph, hint }: { label: string; v: string; on: (v: string) => void; rows: number; ph?: string; hint?: string }) {
  return (
    <label className="mt-3 block first:mt-0">
      {label && <span className="label">{label}</span>}
      <textarea className="input text-sm" rows={rows} value={v} placeholder={ph} onChange={(e) => on(e.target.value)} />
      {hint && <span className="mt-1 block text-[11px] text-zinc-500">{hint}</span>}
    </label>
  )
}
function Chips({ options, value, onPick }: { options: { id: string; label: string }[]; value: string[]; onPick: (id: string) => void }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          onClick={() => onPick(o.id)}
          className={`rounded-xl border px-3 py-1.5 text-sm transition ${value.includes(o.id) ? 'border-indigo-400 bg-indigo-500/15 text-white' : 'border-zinc-800 text-zinc-400 hover:border-zinc-600'}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}
function Check({ on, toggle, label, hint }: { on: boolean; toggle: () => void; label: string; hint?: string }) {
  return (
    <button type="button" onClick={toggle} className={`flex items-start gap-2.5 rounded-xl border px-3 py-2 text-left text-sm transition ${on ? 'border-indigo-400/60 bg-indigo-500/10' : 'border-zinc-800 hover:border-zinc-700'}`}>
      <span className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border text-[10px] ${on ? 'border-indigo-400 bg-indigo-500 text-zinc-950' : 'border-zinc-600'}`}>{on ? '✓' : ''}</span>
      <span>
        <span className={on ? 'text-zinc-100' : 'text-zinc-300'}>{label}</span>
        {hint && <span className="block text-[11px] text-zinc-500">{hint}</span>}
      </span>
    </button>
  )
}
