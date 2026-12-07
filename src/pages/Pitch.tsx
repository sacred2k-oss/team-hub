import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useData } from '../lib/data'
import { useToast } from '../lib/toast'
import { DEFAULT_PITCH, usePitch, type Lang, type PitchSettings } from '../lib/pitch'
import { PageHeader } from '../components/ui'
import UpgradeHint from '../components/UpgradeHint'

/** Start the client presentation, and edit what it shows (packages, prices, contact). */
export default function Pitch() {
  const navigate = useNavigate()
  const toast = useToast()
  const { restaurants } = useData()
  const { pitch, save, canSave, loading } = usePitch()
  const [rid, setRid] = useState('')
  const [lang, setLang] = useState<Lang>(pitch.defaultLang)
  const [form, setForm] = useState<PitchSettings>(pitch)
  const [saving, setSaving] = useState(false)

  // Load saved settings once they arrive.
  useEffect(() => {
    if (!loading) setForm(pitch)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading])

  const dirty = JSON.stringify(form) !== JSON.stringify(pitch)
  const start = () => navigate(`/present?${new URLSearchParams({ ...(rid ? { r: rid } : {}), lang })}`)
  const setPkg = (n: number, v: Partial<PitchSettings['packages'][number]>) =>
    setForm((f) => ({ ...f, packages: f.packages.map((p, i) => (i === n ? { ...p, ...v } : p)) }))

  async function onSave() {
    setSaving(true)
    if (await save(form)) toast('Saved ✓ Both of you now see these prices.')
    setSaving(false)
  }

  const sorted = [...restaurants.rows].filter((r) => r.stage !== 'lost').sort((a, b) => a.name.localeCompare(b.name))

  return (
    <>
      <PageHeader title="Client pitch" subtitle="A full-screen presentation for video calls. Share your screen, press start." />

      {/* ---------- Start ---------- */}
      <section className="card mb-5 border-indigo-500/60">
        <h2 className="mb-3">Start presentation</h2>
        <div className="grid gap-3 md:grid-cols-[1fr_auto_auto]">
          <label>
            <span className="label">For which restaurant? (puts their name everywhere)</span>
            <select className="select" value={rid} onChange={(e) => setRid(e.target.value)}>
              <option value="">— general, no name —</option>
              {sorted.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                  {r.city ? ` · ${r.city}` : ''}
                </option>
              ))}
            </select>
          </label>
          <div>
            <span className="label">Language</span>
            <div className="flex border border-zinc-800">
              {(['de', 'en'] as const).map((l) => (
                <button key={l} onClick={() => setLang(l)} className={`px-4 py-2 font-mono text-sm uppercase ${lang === l ? 'bg-indigo-500 text-black' : 'text-zinc-400 hover:text-zinc-200'}`}>
                  {l}
                </button>
              ))}
            </div>
          </div>
          <div className="flex items-end">
            <button className="btn-primary w-full px-6 py-2.5 text-sm" onClick={start}>
              ▶ Start presentation
            </button>
          </div>
        </div>
        <p className="mt-3 font-mono text-[11px] text-zinc-500">
          In the presentation: ← → or Space to move · L switch DE/EN · F full screen · Esc to leave · the control bar hides itself while you talk. Tip: in Zoom / Meet share this browser tab or window.
        </p>
      </section>

      {/* ---------- Settings ---------- */}
      {!canSave && <div className="mb-5"><UpgradeHint what="Saving your own prices" file="upgrade-4-pitch.sql" /></div>}

      <section className="card mb-5">
        <h2 className="mb-3">Your details (shown on the first and last slide)</h2>
        <div className="grid gap-3 md:grid-cols-2">
          <Field label="Agency name (what clients see)" v={form.agencyName} on={(v) => setForm({ ...form, agencyName: v })} />
          <Field label="Website" v={form.website} on={(v) => setForm({ ...form, website: v })} ph="www.your-agency.de" />
          <Field label="Email" v={form.email} on={(v) => setForm({ ...form, email: v })} ph="hallo@…" />
          <Field label="Phone / WhatsApp" v={form.phone} on={(v) => setForm({ ...form, phone: v })} ph="+49 …" />
          <Field label="Tagline (DE)" v={form.tagline.de} on={(v) => setForm({ ...form, tagline: { ...form.tagline, de: v } })} />
          <Field label="Tagline (EN)" v={form.tagline.en} on={(v) => setForm({ ...form, tagline: { ...form.tagline, en: v } })} />
        </div>
        <div className="mt-3">
          <span className="label">Default language</span>
          <div className="flex w-fit border border-zinc-800">
            {(['de', 'en'] as const).map((l) => (
              <button key={l} onClick={() => setForm({ ...form, defaultLang: l })} className={`px-4 py-1.5 font-mono text-xs uppercase ${form.defaultLang === l ? 'bg-indigo-500 text-black' : 'text-zinc-400'}`}>
                {l}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="mb-5">
        <h2 className="label mb-2 text-indigo-400">Packages & prices</h2>
        <div className="grid gap-px border border-zinc-800 bg-zinc-800 lg:grid-cols-3">
          {form.packages.map((p, n) => (
            <div key={p.id} className="space-y-3 bg-zinc-950 p-4">
              <div className="grid grid-cols-[1fr_90px_90px] gap-2">
                <Field label="Name" v={p.name} on={(v) => setPkg(n, { name: v })} />
                <Field label="€ / month" v={String(p.price)} on={(v) => setPkg(n, { price: Number(v.replace(',', '.')) || 0 })} />
                <Field label="Setup €" v={String(p.setup)} on={(v) => setPkg(n, { setup: Number(v.replace(',', '.')) || 0 })} />
              </div>
              <label className="flex items-center gap-2 text-sm text-zinc-300">
                <input type="checkbox" className="h-4 w-4 accent-[#ff9900]" checked={p.recommended} onChange={(e) => setForm((f) => ({ ...f, packages: f.packages.map((x, i) => ({ ...x, recommended: i === n ? e.target.checked : e.target.checked ? false : x.recommended })) }))} />
                Recommended (highlighted)
              </label>
              <Lines label="What's included (DE) — one per line" v={p.features.de} on={(v) => setPkg(n, { features: { ...p.features, de: v } })} />
              <Lines label="What's included (EN) — one per line" v={p.features.en} on={(v) => setPkg(n, { features: { ...p.features, en: v } })} />
            </div>
          ))}
        </div>
        <p className="mt-2 font-mono text-[11px] text-zinc-500">If a restaurant's monthly price in the pipeline matches a package, that package is highlighted with their name.</p>
      </section>

      <section className="card mb-5">
        <h2 className="mb-3">Extras & promises</h2>
        <div className="grid gap-4 md:grid-cols-2">
          <label className="block">
            <span className="label">Extras — one per line: English | Deutsch | price</span>
            <textarea
              className="input font-mono text-[13px]"
              rows={5}
              value={form.extras.map((e) => `${e.en} | ${e.de} | ${e.price}`).join('\n')}
              onChange={(e) =>
                setForm({
                  ...form,
                  extras: e.target.value
                    .split('\n')
                    .map((l) => l.split('|').map((x) => x.trim()))
                    .filter((x) => x[0])
                    .map(([en, de, price]) => ({ en, de: de || en, price: price || '' })),
                })
              }
            />
          </label>
          <div className="grid gap-3">
            <Lines label="Promises (DE) — one per line" v={form.promises.de} on={(v) => setForm({ ...form, promises: { ...form.promises, de: v } })} />
            <Lines label="Promises (EN) — one per line" v={form.promises.en} on={(v) => setForm({ ...form, promises: { ...form.promises, en: v } })} />
          </div>
        </div>
      </section>

      <div className="sticky bottom-20 z-10 flex items-center justify-end gap-2 border border-zinc-800 bg-black p-2 md:bottom-4">
        <span className="mr-auto pl-2 font-mono text-[11px] text-zinc-500">{dirty ? 'Unsaved changes' : 'All saved'}</span>
        <button
          className="btn-ghost"
          onClick={() => {
            if (confirm('Reset all presentation texts and prices to the defaults?')) setForm(DEFAULT_PITCH)
          }}
        >
          Reset to defaults
        </button>
        <button className="btn-primary" onClick={onSave} disabled={!canSave || !dirty || saving}>
          {saving ? 'Saving…' : 'Save'}
        </button>
      </div>
    </>
  )
}

function Field({ label, v, on, ph }: { label: string; v: string; on: (v: string) => void; ph?: string }) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      <input className="input" value={v} placeholder={ph} onChange={(e) => on(e.target.value)} />
    </label>
  )
}

function Lines({ label, v, on }: { label: string; v: string[]; on: (v: string[]) => void }) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      <textarea className="input text-[13px]" rows={4} value={v.join('\n')} onChange={(e) => on(e.target.value.split('\n'))} />
    </label>
  )
}
