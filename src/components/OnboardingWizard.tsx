import { useMemo, useState, type ReactNode } from 'react'
import { useAuth } from '../lib/auth'
import { useData } from '../lib/data'
import { useToast } from '../lib/toast'
import { chime } from '../lib/sound'
import { confetti } from '../lib/confetti'
import { formatDate } from '../lib/dates'
import { SITE_STYLES } from '../lib/siteStyles'
import { defaultIntake, generateTasks, SERVICES, type DraftTask, type Intake, type ServiceId } from '../lib/onboarding'
import { PRIORITIES, type Restaurant } from '../lib/types'
import Modal from './Modal'
import UpgradeHint from './UpgradeHint'

const STEPS = ['What they want', 'Details', 'Plan', 'To-do list'] as const

/** Ask the client's wishes step by step, then create a to-do list made for them. */
export default function OnboardingWizard({ restaurant, onClose }: { restaurant: Restaurant; onClose: () => void }) {
  const { me, members } = useAuth()
  const { tasks, restaurants, projects, log } = useData()
  const toast = useToast()
  const partner = members.find((m) => m.email !== me?.email)?.email ?? null
  const [step, setStep] = useState(0)
  const [i, setI] = useState<Intake>(() => ({ ...defaultIntake(me?.email ?? ''), ...((restaurant.intake as Partial<Intake>) ?? {}) }))
  const [drafts, setDrafts] = useState<DraftTask[] | null>(null)
  const [saving, setSaving] = useState(false)

  const upgraded = 'intake' in restaurant && (tasks.rows.length === 0 || 'restaurant_id' in tasks.rows[0])
  const existing = tasks.rows.filter((t) => t.restaurant_id === restaurant.id)
  const agencyProject = projects.rows.find((p) => /restaurant/i.test(p.name)) ?? null

  const set = <K extends keyof Intake>(k: K, v: Intake[K]) => setI((x) => ({ ...x, [k]: v }))
  const sub = <K extends 'website' | 'google' | 'reservations' | 'nfc' | 'social' | 'menu' | 'ordering'>(k: K, v: Partial<Intake[K]>) =>
    setI((x) => ({ ...x, [k]: { ...x[k], ...v } }))
  const has = (s: ServiceId) => i.services.includes(s)

  function next() {
    if (step === 2) setDrafts(generateTasks(i, restaurant, partner))
    setStep((s) => s + 1)
  }

  async function create() {
    if (!drafts) return
    const chosen = drafts.filter((d) => d.include)
    setSaving(true)
    const base = tasks.rows.filter((t) => t.status === 'todo').reduce((m, t) => Math.max(m, t.position), 0)
    const added = await tasks.insertMany(
      chosen.map((d, n) => ({
        title: d.title,
        description: d.description,
        priority: d.priority,
        due_date: d.due,
        assignee: d.assignee || null,
        status: 'todo' as const,
        position: base + (n + 1) * 1000,
        project_id: agencyProject?.id ?? null,
        restaurant_id: restaurant.id,
      })),
    )
    if (added) {
      await restaurants.update(restaurant.id, { intake: { ...i, doneAt: new Date().toISOString() } as unknown as Record<string, unknown> })
      void log('note', restaurant.name, { detail: `Onboarding: ${added.length} tasks created (go-live ${formatDate(i.golive)})`, restaurant_id: restaurant.id })
      chime('success')
      confetti(90)
      toast(`🚀 ${added.length} tasks created for ${restaurant.name}`)
      onClose()
    }
    setSaving(false)
  }

  if (!upgraded) {
    return (
      <Modal title={`Onboard ${restaurant.name}`} onClose={onClose}>
        <UpgradeHint what="Client onboarding" />
        <p className="mt-3 text-xs text-zinc-500">File: supabase/upgrade-3-client-onboarding.sql</p>
      </Modal>
    )
  }

  const chosenCount = drafts?.filter((d) => d.include).length ?? 0

  return (
    <Modal
      title={`🚀 Onboard ${restaurant.name}`}
      onClose={onClose}
      footer={
        <>
          {step > 0 && (
            <button className="btn-ghost" onClick={() => setStep((s) => s - 1)}>
              ← Back
            </button>
          )}
          <div className="flex-1" />
          {step < 3 ? (
            <button className="btn-primary" onClick={next} disabled={step === 0 && !i.services.length}>
              {step === 2 ? 'Make the to-do list →' : 'Next →'}
            </button>
          ) : (
            <button className="btn-primary" onClick={create} disabled={saving || !chosenCount}>
              {saving ? 'Creating…' : `Create ${chosenCount} tasks`}
            </button>
          )}
        </>
      }
    >
      {/* progress */}
      <div className="mb-5 flex gap-1.5">
        {STEPS.map((s, n) => (
          <div key={s} className="flex-1">
            <div className={`h-1.5 rounded-full ${n <= step ? 'bg-indigo-500' : 'bg-zinc-800'}`} />
            <div className={`mt-1 text-[11px] ${n === step ? 'text-zinc-200' : 'text-zinc-500'}`}>{s}</div>
          </div>
        ))}
      </div>

      {existing.length > 0 && step === 0 && (
        <p className="mb-4 rounded-xl border border-amber-500/30 bg-amber-500/5 p-3 text-xs text-amber-200">
          {restaurant.name} already has {existing.length} onboarding tasks ({existing.filter((t) => t.status === 'done').length} done). Running this again adds new ones.
        </p>
      )}

      {step === 0 && (
        <>
          <Q title={`What did ${restaurant.contact_person || 'the client'} buy?`} hint="Tick everything that's part of their package." />
          <div className="grid gap-2 sm:grid-cols-2">
            {SERVICES.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => set('services', has(s.id) ? i.services.filter((x) => x !== s.id) : [...i.services, s.id])}
                className={`flex items-start gap-3 rounded-xl border p-3 text-left transition ${has(s.id) ? 'border-indigo-400 bg-indigo-500/10' : 'border-zinc-800 hover:border-zinc-600'}`}
              >
                <span className="text-xl">{s.emoji}</span>
                <span>
                  <span className="block text-sm font-medium">{s.label}</span>
                  <span className="block text-[11px] text-zinc-500">{s.hint}</span>
                </span>
              </button>
            ))}
          </div>
        </>
      )}

      {step === 1 && (
        <div className="space-y-6">
          {has('website') && (
            <Group title="🌐 Website">
              <Q title="Do they have a domain (www…)?" />
              <Pick value={i.website.domain} onPick={(v) => sub('website', { domain: v })} options={[['have', 'Yes, they have one'], ['new', 'No, need a new one'], ['unsure', 'Not sure']]} />
              {i.website.domain !== 'unsure' && <Text label={i.website.domain === 'new' ? 'Wished domain' : 'Their domain'} v={i.website.domainName} on={(v) => sub('website', { domainName: v })} ph="trattoria-roma.de" />}
              <Text label="Old website to replace (optional)" v={i.website.oldSite} on={(v) => sub('website', { oldSite: v })} ph="https://…" />
              <Q title="Which style did they like?" hint="Show them the Style gallery in the Website studio." />
              <div className="flex flex-wrap gap-1.5">
                {SITE_STYLES.map((s) => (
                  <Chip key={s.id} on={i.website.style === s.id} click={() => sub('website', { style: s.id })}>
                    {s.name}
                  </Chip>
                ))}
              </div>
              <Q title="Logo?" />
              <Pick value={i.website.logo} onPick={(v) => sub('website', { logo: v })} options={[['have', 'They have one'], ['need', 'Design one'], ['none', 'Just text is fine']]} />
              <Q title="Photos?" />
              <Pick value={i.website.photos} onPick={(v) => sub('website', { photos: v })} options={[['have', 'They have good photos'], ['shoot', 'We do a photo shoot'], ['stock', 'Use stock photos']]} />
              <Q title="Where is the menu now?" />
              <Pick value={i.website.menuSource} onPick={(v) => sub('website', { menuSource: v })} options={[['pdf', 'PDF / file'], ['paper', 'Only on paper'], ['website', 'On old website'], ['none', 'Needs writing']]} />
              <Q title="Languages" />
              <Pick value={i.website.languages} onPick={(v) => sub('website', { languages: v })} options={[['de', 'German'], ['de-en', 'German + English']]} />
            </Group>
          )}
          {has('google') && (
            <Group title="📍 Google profile">
              <Q title="Do they have a Google Business profile?" />
              <Pick value={i.google.status} onPick={(v) => sub('google', { status: v })} options={[['access', 'Yes, and we can get access'], ['no-access', 'Yes, but nobody knows the login'], ['none', 'No profile yet']]} />
            </Group>
          )}
          {has('reservations') && (
            <Group title="📅 Reservations">
              <Q title="How should guests book?" />
              <Pick value={i.reservations.tool} onPick={(v) => sub('reservations', { tool: v })} options={[['form', 'Simple form → email'], ['thefork', 'TheFork'], ['opentable', 'OpenTable'], ['quandoo', 'Quandoo'], ['phone', 'Phone only']]} />
            </Group>
          )}
          {has('nfc') && (
            <Group title="⭐ NFC review cards">
              <label className="block">
                <span className="label">How many tables?</span>
                <input type="number" min={1} className="input w-32" value={i.nfc.tables} onChange={(e) => sub('nfc', { tables: Math.max(1, Number(e.target.value) || 1) })} />
              </label>
              <Q title="Cards with their logo?" />
              <Pick value={i.nfc.logo ? 'yes' : 'no'} onPick={(v) => sub('nfc', { logo: v === 'yes' })} options={[['yes', 'Yes, with logo'], ['no', 'Plain cards']]} />
            </Group>
          )}
          {has('social') && (
            <Group title="📸 Social media">
              <Q title="Which platforms?" />
              <div className="flex flex-wrap gap-1.5">
                {['Instagram', 'Facebook', 'TikTok'].map((p) => (
                  <Chip key={p} on={i.social.platforms.includes(p)} click={() => sub('social', { platforms: i.social.platforms.includes(p) ? i.social.platforms.filter((x) => x !== p) : [...i.social.platforms, p] })}>
                    {p}
                  </Chip>
                ))}
              </div>
              <label className="block">
                <span className="label">Posts per week</span>
                <input type="number" min={0} className="input w-32" value={i.social.postsPerWeek} onChange={(e) => sub('social', { postsPerWeek: Math.max(0, Number(e.target.value) || 0) })} />
              </label>
            </Group>
          )}
          {has('menu') && (
            <Group title="📖 Digital menu">
              <Q title="QR codes on the tables?" />
              <Pick value={i.menu.qr ? 'yes' : 'no'} onPick={(v) => sub('menu', { qr: v === 'yes' })} options={[['yes', 'Yes'], ['no', 'No']]} />
              <Q title="Languages" />
              <Pick value={i.menu.languages} onPick={(v) => sub('menu', { languages: v })} options={[['de', 'German'], ['de-en', 'German + English']]} />
            </Group>
          )}
          {has('ordering') && (
            <Group title="🛵 Online ordering">
              <Text label="Which platform? (Lieferando, Wolt, own shop…)" v={i.ordering.platform} on={(v) => sub('ordering', { platform: v })} ph="Wolt" />
            </Group>
          )}
        </div>
      )}

      {step === 2 && (
        <div className="space-y-4">
          <label className="block">
            <span className="label">When should everything be live?</span>
            <input type="date" className="input" value={i.golive} onChange={(e) => set('golive', e.target.value)} />
            <span className="mt-1 block text-[11px] text-zinc-500">Due dates are spread out between today and this date.</span>
          </label>
          <div>
            <span className="label">Who leads this client?</span>
            <div className="flex flex-wrap gap-1.5">
              {members.map((m) => (
                <Chip key={m.email} on={i.lead === m.email} click={() => set('lead', m.email)}>
                  {m.display_name.split(' ')[0]}
                </Chip>
              ))}
            </div>
          </div>
          <div>
            <span className="label">Best way to reach {restaurant.contact_person || 'them'}</span>
            <Pick value={i.contactBy} onPick={(v) => set('contactBy', v)} options={[['whatsapp', 'WhatsApp'], ['phone', 'Phone'], ['email', 'Email'], ['visit', 'Drop by']]} />
          </div>
          <Text label="Best time (optional)" v={i.bestTime} on={(v) => set('bestTime', v)} ph="Mornings before 11, never Friday evening" />
          <label className="block">
            <span className="label">Anything else they said?</span>
            <textarea className="input text-sm" rows={3} value={i.notes} onChange={(e) => set('notes', e.target.value)} placeholder="Wants the terrace in the photos, opening a 2nd location in spring…" />
          </label>
        </div>
      )}

      {step === 3 && drafts && <Review drafts={drafts} setDrafts={setDrafts} members={members.map((m) => ({ email: m.email, name: m.display_name.split(' ')[0] }))} />}
    </Modal>
  )
}

function Review({ drafts, setDrafts, members }: { drafts: DraftTask[]; setDrafts: (d: DraftTask[]) => void; members: { email: string; name: string }[] }) {
  const groups = useMemo(() => [...new Set(drafts.map((d) => d.group))], [drafts])
  const upd = (key: string, v: Partial<DraftTask>) => setDrafts(drafts.map((d) => (d.key === key ? { ...d, ...v } : d)))
  return (
    <div className="space-y-4">
      <p className="text-sm text-zinc-400">Here's the plan made from their answers. Untick what you don't need, edit anything, then create.</p>
      {groups.map((g) => (
        <section key={g}>
          <h3 className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-zinc-500">{g}</h3>
          <ul className="space-y-1.5">
            {drafts
              .filter((d) => d.group === g)
              .map((d) => {
                const p = PRIORITIES.find((x) => x.id === d.priority)!
                return (
                  <li key={d.key} className={`rounded-xl border p-2.5 transition ${d.include ? 'border-zinc-700 bg-zinc-900/60' : 'border-zinc-800 opacity-45'}`}>
                    <div className="flex items-start gap-2.5">
                      <input type="checkbox" className="mt-1.5 h-4 w-4 shrink-0 accent-[#ff9900]" checked={d.include} onChange={(e) => upd(d.key, { include: e.target.checked })} />
                      <div className="min-w-0 flex-1">
                        <input className="w-full bg-transparent text-sm outline-none" value={d.title} onChange={(e) => upd(d.key, { title: e.target.value })} />
                        {d.description && <p className="mt-0.5 text-[11px] leading-snug text-zinc-500">{d.description}</p>}
                        <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs">
                          <span className={`h-2 w-2 rounded-full ${p.dot}`} title={`${p.label} priority`} />
                          <input type="date" className="rounded-lg border border-zinc-800 bg-zinc-950 px-2 py-0.5 text-xs" value={d.due} onChange={(e) => upd(d.key, { due: e.target.value })} />
                          <select className="rounded-lg border border-zinc-800 bg-zinc-950 px-2 py-0.5 text-xs" value={d.assignee} onChange={(e) => upd(d.key, { assignee: e.target.value })}>
                            {members.map((m) => (
                              <option key={m.email} value={m.email}>
                                {m.name}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    </div>
                  </li>
                )
              })}
          </ul>
        </section>
      ))}
    </div>
  )
}

// ---------- small helpers ----------
function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-3 rounded-2xl border border-zinc-800 p-4">
      <h3 className="font-medium">{title}</h3>
      {children}
    </section>
  )
}
function Q({ title, hint }: { title: string; hint?: string }) {
  return (
    <div className="mb-2">
      <div className="text-sm text-zinc-200">{title}</div>
      {hint && <div className="text-[11px] text-zinc-500">{hint}</div>}
    </div>
  )
}
function Chip({ on, click, children }: { on: boolean; click: () => void; children: ReactNode }) {
  return (
    <button type="button" onClick={click} className={`rounded-xl border px-3 py-1.5 text-sm transition ${on ? 'border-indigo-400 bg-indigo-500/15 text-white' : 'border-zinc-800 text-zinc-400 hover:border-zinc-600'}`}>
      {children}
    </button>
  )
}
function Pick<V extends string>({ value, onPick, options }: { value: V; onPick: (v: V) => void; options: [V, string][] }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {options.map(([v, label]) => (
        <Chip key={v} on={value === v} click={() => onPick(v)}>
          {label}
        </Chip>
      ))}
    </div>
  )
}
function Text({ label, v, on, ph }: { label: string; v: string; on: (v: string) => void; ph?: string }) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      <input className="input" value={v} placeholder={ph} onChange={(e) => on(e.target.value)} />
    </label>
  )
}
