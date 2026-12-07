import { useState, type FormEvent } from 'react'
import Modal from './Modal'
import { useData } from '../lib/data'
import { todayISO } from '../lib/dates'
import { STAGES, type Restaurant, type Stage } from '../lib/types'
import RestaurantExtras from './RestaurantExtras'
import OnboardingPanel from './OnboardingPanel'

export type RestaurantDraft = Partial<Restaurant>

export default function RestaurantModal({ restaurant, onClose }: { restaurant: RestaurantDraft; onClose: () => void }) {
  const { restaurants } = useData()
  const isNew = !restaurant.id
  const [form, setForm] = useState({
    name: restaurant.name ?? '',
    city: restaurant.city ?? '',
    contact_person: restaurant.contact_person ?? '',
    phone: restaurant.phone ?? '',
    email: restaurant.email ?? '',
    stage: restaurant.stage ?? ('lead' as Stage),
    monthly_price: String(restaurant.monthly_price ?? 79),
    start_date: restaurant.start_date ?? '',
    next_step: restaurant.next_step ?? '',
    next_step_date: restaurant.next_step_date ?? '',
    notes: restaurant.notes ?? '',
  })
  const [saving, setSaving] = useState(false)
  const set = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) => setForm((f) => ({ ...f, [k]: v }))

  function setStage(stage: Stage) {
    // First time it becomes "Paying": fill in today's date as the start date.
    setForm((f) => ({ ...f, stage, start_date: stage === 'paying' && !f.start_date ? todayISO() : f.start_date }))
  }

  async function save(e: FormEvent) {
    e.preventDefault()
    if (!form.name.trim()) return
    setSaving(true)
    const price = Number(form.monthly_price.replace(',', '.'))
    const values: Partial<Restaurant> = {
      name: form.name.trim(),
      city: form.city.trim(),
      contact_person: form.contact_person.trim(),
      phone: form.phone.trim(),
      email: form.email.trim(),
      stage: form.stage,
      monthly_price: Number.isFinite(price) && price >= 0 ? price : 79,
      start_date: form.start_date || null,
      next_step: form.next_step,
      next_step_date: form.next_step_date || null,
      notes: form.notes,
    }
    const bottomOf = (s: Stage) =>
      restaurants.rows.filter((r) => r.stage === s).reduce((max, r) => Math.max(max, r.position), 0) + 1000
    let ok: boolean
    if (isNew) {
      values.position = bottomOf(form.stage)
      ok = !!(await restaurants.insert(values))
    } else {
      if (restaurant.stage !== form.stage) values.position = bottomOf(form.stage)
      ok = await restaurants.update(restaurant.id!, values)
    }
    setSaving(false)
    if (ok) onClose()
  }

  async function del() {
    if (!restaurant.id || !confirm(`Delete "${restaurant.name}"? Tip: moving it to "Lost" keeps the history.`)) return
    if (await restaurants.remove(restaurant.id)) onClose()
  }

  const mapsUrl = form.name ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${form.name} ${form.city}`)}` : null

  return (
    <Modal
      title={isNew ? 'New restaurant' : restaurant.name || 'Restaurant'}
      onClose={onClose}
      footer={
        <>
          {!isNew && (
            <button type="button" className="btn-danger" onClick={del}>
              Delete
            </button>
          )}
          <div className="flex-1" />
          <button type="button" className="btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" form="restaurant-form" className="btn-primary" disabled={saving || !form.name.trim()}>
            {saving ? 'Saving…' : 'Save'}
          </button>
        </>
      }
    >
      <form id="restaurant-form" onSubmit={save} className="space-y-4">
        {/* Quick actions for on-the-road use */}
        {!isNew && (
          <div className="grid grid-cols-5 gap-2">
            <a className="btn-primary px-2" href={`#/present?r=${restaurant.id}`} onClick={onClose}>
              ▶ Present
            </a>
            <a className="btn-ghost border border-indigo-500/50 px-2 text-indigo-300" href={`#/quote?r=${restaurant.id}`} onClick={onClose}>
              Offer
            </a>
            <a className={`btn-ghost border border-zinc-800 ${form.phone ? '' : 'pointer-events-none opacity-40'}`} href={form.phone ? `tel:${form.phone.replace(/\s/g, '')}` : undefined}>
              Call
            </a>
            <a className={`btn-ghost border border-zinc-800 ${form.email ? '' : 'pointer-events-none opacity-40'}`} href={form.email ? `mailto:${form.email}` : undefined}>
              Email
            </a>
            <a className="btn-ghost border border-zinc-800" href={mapsUrl ?? undefined} target="_blank" rel="noreferrer">
              Map
            </a>
          </div>
        )}

        <div>
          <span className="label">Stage</span>
          <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-5">
            {STAGES.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setStage(s.id)}
                className={`flex items-center justify-center gap-1.5 border px-2 py-2.5 text-sm transition ${
                  form.stage === s.id ? 'border-indigo-400 bg-indigo-500/15 text-white' : 'border-zinc-800 text-zinc-400'
                }`}
              >
                <span className={`h-2 w-2 shrink-0 rounded-full ${s.dot}`} />
                {s.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="col-span-2">
            <label className="label" htmlFor="r-name">Restaurant name</label>
            <input id="r-name" className="input" autoFocus={isNew} value={form.name} onChange={(e) => set('name', e.target.value)} />
          </div>
          <div>
            <label className="label" htmlFor="r-city">City</label>
            <input id="r-city" className="input" value={form.city} onChange={(e) => set('city', e.target.value)} />
          </div>
          <div>
            <label className="label" htmlFor="r-contact">Contact person</label>
            <input id="r-contact" className="input" value={form.contact_person} onChange={(e) => set('contact_person', e.target.value)} />
          </div>
          <div>
            <label className="label" htmlFor="r-phone">Phone</label>
            <input id="r-phone" type="tel" inputMode="tel" className="input" value={form.phone} onChange={(e) => set('phone', e.target.value)} />
          </div>
          <div>
            <label className="label" htmlFor="r-email">Email</label>
            <input id="r-email" type="email" inputMode="email" className="input" value={form.email} onChange={(e) => set('email', e.target.value)} />
          </div>
        </div>

        <div className="border border-zinc-800 p-3">
          <label className="label" htmlFor="r-next">Next step</label>
          <input id="r-next" className="input" placeholder="e.g. Show mockup to owner" value={form.next_step} onChange={(e) => set('next_step', e.target.value)} />
          <label className="label mt-3" htmlFor="r-next-date">Next step date</label>
          <input id="r-next-date" type="date" className="input" value={form.next_step_date} onChange={(e) => set('next_step_date', e.target.value)} />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label" htmlFor="r-price">Monthly price (€)</label>
            <input id="r-price" inputMode="decimal" className="input" value={form.monthly_price} onChange={(e) => set('monthly_price', e.target.value)} />
          </div>
          <div>
            <label className="label" htmlFor="r-start">Start date</label>
            <input id="r-start" type="date" className="input" value={form.start_date} onChange={(e) => set('start_date', e.target.value)} />
          </div>
        </div>

        <div>
          <label className="label" htmlFor="r-notes">Notes</label>
          <textarea id="r-notes" rows={4} className="input" value={form.notes} onChange={(e) => set('notes', e.target.value)} />
        </div>
      </form>
      {!isNew && (restaurant.stage === 'paying' || form.stage === 'paying' || restaurant.intake) && (
        <div className="mt-5">
          <OnboardingPanel restaurant={restaurant as Restaurant} />
        </div>
      )}
      {!isNew && <RestaurantExtras restaurant={restaurant as Restaurant} />}
    </Modal>
  )
}
