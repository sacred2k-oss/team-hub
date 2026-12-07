import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import { useData } from '../lib/data'
import { useToast } from '../lib/toast'
import { usePitch, type Lang } from '../lib/pitch'
import { addDays, todayISO } from '../lib/dates'
import { copyText, whatsappLink } from '../lib/templates'
import { PageHeader } from '../components/ui'

const VAT = 0.19
const num = (s: string) => Number(String(s).replace(/[^\d,.-]/g, '').replace(',', '.')) || 0
const eur = (n: number) => new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR', minimumFractionDigits: 2 }).format(n)
const dateDE = (iso: string, lang: Lang) => {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, m - 1, d).toLocaleDateString(lang === 'de' ? 'de-DE' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
}

const TXT = {
  offer: { de: 'Angebot', en: 'Offer' },
  no: { de: 'Angebots-Nr.', en: 'Offer no.' },
  date: { de: 'Datum', en: 'Date' },
  valid: { de: 'Gültig bis', en: 'Valid until' },
  for: { de: 'Für', en: 'For' },
  intro: {
    de: 'vielen Dank für das nette Gespräch. Wie besprochen erhalten Sie hier unser Angebot für Ihren digitalen Auftritt – wir kümmern uns um alles, Sie kümmern sich um Ihre Gäste.',
    en: 'thank you for the great conversation. As discussed, here is our offer for your online presence – we take care of everything, you take care of your guests.',
  },
  hello: { de: 'Guten Tag', en: 'Hello' },
  item: { de: 'Leistung', en: 'Item' },
  qty: { de: 'Menge', en: 'Qty' },
  unit: { de: 'Einzelpreis', en: 'Unit price' },
  total: { de: 'Gesamt', en: 'Total' },
  monthly: { de: 'Monatlich', en: 'Monthly' },
  once: { de: 'Einmalig', en: 'One-time' },
  perMonth: { de: '/ Monat', en: '/ month' },
  net: { de: 'Netto', en: 'Net' },
  vat: { de: 'zzgl. 19 % MwSt.', en: 'plus 19% VAT' },
  gross: { de: 'Brutto', en: 'Gross' },
  discount: { de: 'Rabatt', en: 'Discount' },
  firstFree: { de: 'Erster Monat kostenlos', en: 'First month free' },
  included: { de: 'Enthalten', en: 'Included' },
  setup: { de: 'Einrichtung', en: 'Setup' },
  sign: { de: 'Ort, Datum, Unterschrift', en: 'Place, date, signature' },
  accept: { de: 'Angebot angenommen', en: 'Offer accepted' },
  noVat: { de: 'Gemäß § 19 UStG wird keine Umsatzsteuer berechnet.', en: 'No VAT charged (small business, § 19 UStG).' },
}

/** Build a price offer for a restaurant: pick a package + extras, print it as a PDF or send it on WhatsApp. */
export default function Quote() {
  const [params] = useSearchParams()
  const { me } = useAuth()
  const { restaurants, activity, log } = useData()
  const { pitch } = usePitch()
  const toast = useToast()

  const [rid, setRid] = useState(params.get('r') ?? '')
  const r = restaurants.rows.find((x) => x.id === rid)
  const [lang, setLang] = useState<Lang>(pitch.defaultLang)
  const [pkgId, setPkgId] = useState(() => pitch.packages.find((p) => p.recommended)?.id ?? pitch.packages[0]?.id ?? '')
  const pkg = pitch.packages.find((p) => p.id === pkgId) ?? pitch.packages[0]
  const [qty, setQty] = useState<Record<number, number>>({})
  const [discount, setDiscount] = useState(0)
  const [firstFree, setFirstFree] = useState(false)
  const [withVat, setWithVat] = useState(true)
  const [validDays, setValidDays] = useState(14)
  const [note, setNote] = useState('')
  const t = (k: keyof typeof TXT) => TXT[k][lang]

  const today = todayISO()
  const number = `A-${today.replace(/-/g, '')}-${(r?.name ?? 'X').replace(/[^A-Za-z]/g, '').slice(0, 3).toUpperCase() || 'X'}`
  const monthlyList = pkg?.price ?? 0
  const monthly = Math.round(monthlyList * (1 - discount / 100) * 100) / 100
  const extras = pitch.extras.map((e, i) => ({ ...e, unit: num(e.price), n: qty[i] ?? 0 })).filter((e) => e.n > 0)
  const once = (pkg?.setup ?? 0) + extras.reduce((s, e) => s + e.unit * e.n, 0)
  const firstInvoice = (firstFree ? 0 : monthly) + once

  const message = useMemo(() => {
    if (!pkg) return ''
    const hi = lang === 'de' ? `Hallo ${r?.contact_person || 'zusammen'},` : `Hi ${r?.contact_person || 'there'},`
    const lines = [
      hi,
      '',
      lang === 'de' ? `wie besprochen hier unser Angebot${r ? ` für ${r.name}` : ''}:` : `as promised, here is our offer${r ? ` for ${r.name}` : ''}:`,
      '',
      `📦 ${pkg.name}: ${eur(monthly)} ${t('perMonth')}${discount ? ` (${t('discount')} ${discount} %)` : ''}`,
      ...pkg.features[lang].filter(Boolean).map((f) => `• ${f}`),
      ...(extras.length ? ['', `${t('once')}:`, ...extras.map((e) => `• ${e.n}× ${e[lang]} – ${eur(e.unit * e.n)}`)] : []),
      ...(firstFree ? ['', `🎁 ${t('firstFree')}`] : []),
      '',
      pitch.promises[lang].map((p) => `✓ ${p}`).join('  '),
      withVat ? `(${lang === 'de' ? 'Alle Preise zzgl. MwSt.' : 'All prices plus VAT.'})` : '',
      '',
      lang === 'de'
        ? `Das Angebot gilt bis ${dateDE(addDays(today, validDays), lang)}. Wenn alles passt, antworten Sie einfach mit „Ja" – dann legen wir los.`
        : `This offer is valid until ${dateDE(addDays(today, validDays), lang)}. If it all sounds good, just reply "yes" and we'll get started.`,
      '',
      lang === 'de' ? 'Viele Grüße' : 'Best regards',
      `${me?.display_name.split(' ')[0] ?? ''} · ${pitch.agencyName}`,
    ]
    return lines.filter((l, i, a) => !(l === '' && a[i - 1] === '')).join('\n')
  }, [pkg, lang, r, monthly, discount, extras, firstFree, pitch, withVat, validDays, today, me]) // eslint-disable-line react-hooks/exhaustive-deps

  async function markSent() {
    if (!r || !pkg) return
    const early = r.stage === 'lead' || r.stage === 'visited'
    await restaurants.update(r.id, {
      monthly_price: monthly,
      stage: early ? 'mockup_sent' : r.stage,
      next_step: lang === 'de' ? 'Nachfassen: Angebot' : 'Follow up on the offer',
      next_step_date: addDays(today, 3),
    })
    if (!activity.missing) void log('email', `Offer sent: ${pkg.name} · ${eur(monthly)}/month`, { restaurant_id: r.id, detail: number })
    toast(`✓ ${r.name}: price set to ${eur(monthly)}, follow-up in 3 days`)
  }

  const sorted = [...restaurants.rows].filter((x) => x.stage !== 'lost').sort((a, b) => a.name.localeCompare(b.name))

  return (
    <>
      <PageHeader
        title="Offers"
        subtitle="Pick a package, add extras, then print a PDF offer or send it on WhatsApp. Prices come from Client pitch."
        actions={
          <Link to="/pitch" className="font-mono text-[11px] text-zinc-500 hover:text-indigo-300">
            Edit packages →
          </Link>
        }
      />

      <div className="grid gap-4 xl:grid-cols-[380px_1fr]">
        {/* ---------- Controls ---------- */}
        <div className="space-y-4 no-print">
          <section className="card space-y-3">
            <h2>1 · Customer</h2>
            <select className="select" value={rid} onChange={(e) => setRid(e.target.value)}>
              <option value="">— no restaurant (blank offer) —</option>
              {sorted.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.name}
                  {x.city ? ` · ${x.city}` : ''}
                </option>
              ))}
            </select>
            <div className="flex gap-px border border-zinc-800 bg-zinc-800">
              {(['de', 'en'] as const).map((l) => (
                <button key={l} onClick={() => setLang(l)} className={`flex-1 py-1.5 font-mono text-xs uppercase ${lang === l ? 'bg-indigo-500 text-black' : 'bg-black text-zinc-400'}`}>
                  {l === 'de' ? 'Deutsch' : 'English'}
                </button>
              ))}
            </div>
          </section>

          <section className="card space-y-2">
            <h2>2 · Package</h2>
            {pitch.packages.map((p) => (
              <button
                key={p.id}
                onClick={() => setPkgId(p.id)}
                className={`flex w-full items-center justify-between border px-3 py-2 text-left ${p.id === pkg?.id ? 'border-indigo-500 bg-indigo-500/10' : 'border-zinc-800 hover:border-zinc-600'}`}
              >
                <span>
                  <span className="font-medium">{p.name}</span>
                  {p.recommended && <span className="ml-2 font-mono text-[10px] text-indigo-400">★ RECOMMENDED</span>}
                  <span className="block text-[11px] text-zinc-500">{p.features.en.filter(Boolean).length} things included</span>
                </span>
                <span className="font-mono text-sm">{eur(p.price)}</span>
              </button>
            ))}
          </section>

          <section className="card space-y-2">
            <h2>3 · Extras (one-time)</h2>
            {pitch.extras.map((e, i) => (
              <div key={i} className="flex items-center gap-2">
                <span className="min-w-0 flex-1 truncate text-[13px]">{e.en}</span>
                <span className="font-mono text-[11px] text-zinc-500">{e.price}</span>
                <div className="flex border border-zinc-800">
                  <button className="w-7 py-1 text-zinc-400 hover:text-indigo-300" onClick={() => setQty((q) => ({ ...q, [i]: Math.max(0, (q[i] ?? 0) - 1) }))}>
                    −
                  </button>
                  <span className="w-7 py-1 text-center font-mono text-[12px]">{qty[i] ?? 0}</span>
                  <button className="w-7 py-1 text-zinc-400 hover:text-indigo-300" onClick={() => setQty((q) => ({ ...q, [i]: (q[i] ?? 0) + 1 }))}>
                    +
                  </button>
                </div>
              </div>
            ))}
          </section>

          <section className="card space-y-3">
            <h2>4 · Deal terms</h2>
            <div>
              <span className="label">Discount on the monthly price</span>
              <div className="flex gap-px border border-zinc-800 bg-zinc-800">
                {[0, 10, 15, 20, 25].map((d) => (
                  <button key={d} onClick={() => setDiscount(d)} className={`flex-1 py-1.5 font-mono text-xs ${discount === d ? 'bg-indigo-500 text-black' : 'bg-black text-zinc-400'}`}>
                    {d ? `−${d}%` : 'none'}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <span className="label">Valid for</span>
              <div className="flex gap-px border border-zinc-800 bg-zinc-800">
                {[7, 14, 30].map((d) => (
                  <button key={d} onClick={() => setValidDays(d)} className={`flex-1 py-1.5 font-mono text-xs ${validDays === d ? 'bg-indigo-500 text-black' : 'bg-black text-zinc-400'}`}>
                    {d} days
                  </button>
                ))}
              </div>
            </div>
            <Toggle on={firstFree} set={setFirstFree} label="First month free" />
            <Toggle on={withVat} set={setWithVat} label="Add 19% VAT (turn off if you're a Kleinunternehmer)" />
            <label className="block">
              <span className="label">Personal note on the offer (optional)</span>
              <textarea className="input text-[13px]" rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Includes 3 tables of NFC stands" />
            </label>
          </section>

          <section className="card space-y-2">
            <h2>5 · Send it</h2>
            <div className="grid grid-cols-2 gap-2">
              <button className="btn-primary" onClick={() => window.print()}>
                Print / PDF
              </button>
              <button
                className="btn-ghost border border-zinc-800"
                onClick={async () => {
                  if (await copyText(message)) toast('📋 Offer text copied')
                }}
              >
                Copy as text
              </button>
              <a
                className={`btn-ghost border border-zinc-800 ${r?.phone ? '' : 'pointer-events-none opacity-40'}`}
                href={r?.phone ? whatsappLink(r.phone, message) : undefined}
                target="_blank"
                rel="noreferrer"
              >
                WhatsApp
              </a>
              <a
                className={`btn-ghost border border-zinc-800 ${r?.email ? '' : 'pointer-events-none opacity-40'}`}
                href={r?.email ? `mailto:${r.email}?subject=${encodeURIComponent(`${t('offer')} ${number} – ${pitch.agencyName}`)}&body=${encodeURIComponent(message)}` : undefined}
              >
                Email
              </a>
            </div>
            <button className="btn-ghost w-full border border-indigo-500/50 text-indigo-300" disabled={!r} onClick={markSent}>
              ✓ Mark as sent {r ? `(sets ${eur(monthly)}/mo + follow-up)` : '(pick a restaurant)'}
            </button>
            <p className="text-[11px] text-zinc-600">Tip: in the print window choose “Save as PDF”. Only the offer is printed.</p>
          </section>
        </div>

        {/* ---------- The offer (paper) ---------- */}
        <div className="overflow-x-auto">
          <div id="print-area" className="mx-auto w-full max-w-[820px] bg-white p-8 text-[13px] leading-relaxed text-[#1a1a1a] shadow-[0_0_0_1px_#222] sm:p-12" style={{ fontFamily: '"IBM Plex Sans", system-ui, sans-serif' }}>
            <div className="flex items-start justify-between gap-6 border-b-2 border-[#ff9900] pb-5">
              <div>
                <div className="text-[22px] font-bold tracking-tight">{pitch.agencyName}</div>
                <div className="mt-1 text-[12px] text-[#666]">
                  {[pitch.website, pitch.email, pitch.phone].filter(Boolean).join(' · ') || <span className="text-[#bbb]">Add your contact details on the Client pitch page</span>}
                </div>
              </div>
              <div className="text-right">
                <div className="text-[26px] font-light uppercase tracking-[0.2em] text-[#ff9900]">{t('offer')}</div>
                <table className="ml-auto mt-1 text-[12px]">
                  <tbody>
                    <tr>
                      <td className="pr-3 text-[#888]">{t('no')}</td>
                      <td className="font-mono">{number}</td>
                    </tr>
                    <tr>
                      <td className="pr-3 text-[#888]">{t('date')}</td>
                      <td>{dateDE(today, lang)}</td>
                    </tr>
                    <tr>
                      <td className="pr-3 text-[#888]">{t('valid')}</td>
                      <td>{dateDE(addDays(today, validDays), lang)}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            <div className="mt-6">
              <div className="text-[11px] uppercase tracking-wider text-[#888]">{t('for')}</div>
              <div className="text-[16px] font-semibold">{r?.name || '__________________'}</div>
              {r && <div className="text-[#555]">{[r.contact_person, r.city].filter(Boolean).join(' · ')}</div>}
            </div>

            <p className="mt-6">
              {t('hello')}
              {r?.contact_person ? ` ${r.contact_person}` : ''},
              <br />
              {TXT.intro[lang]}
            </p>

            <table className="mt-6 w-full border-collapse text-[13px]">
              <thead>
                <tr className="border-b border-[#ddd] text-left text-[11px] uppercase tracking-wider text-[#888]">
                  <th className="py-2 font-medium">{t('item')}</th>
                  <th className="w-14 whitespace-nowrap py-2 pl-3 text-right font-medium">{t('qty')}</th>
                  <th className="w-28 whitespace-nowrap py-2 pl-3 text-right font-medium">{t('unit')}</th>
                  <th className="w-36 whitespace-nowrap py-2 pl-3 text-right font-medium">{t('total')}</th>
                </tr>
              </thead>
              <tbody>
                {pkg && (
                  <tr className="border-b border-[#eee] align-top">
                    <td className="py-3 pr-4">
                      <div className="font-semibold">
                        {lang === 'de' ? 'Paket' : 'Package'} „{pkg.name}" <span className="font-normal text-[#888]">· {t('monthly')}</span>
                      </div>
                      <ul className="mt-1 grid gap-x-4 text-[12px] text-[#555] sm:grid-cols-2">
                        {pkg.features[lang].filter(Boolean).map((f) => (
                          <li key={f}>✓ {f}</li>
                        ))}
                      </ul>
                    </td>
                    <td className="py-3 text-right">1</td>
                    <td className="whitespace-nowrap py-3 text-right">
                      {discount > 0 && <div className="text-[11px] text-[#999] line-through">{eur(monthlyList)}</div>}
                      {eur(monthly)}
                    </td>
                    <td className="whitespace-nowrap py-3 text-right font-semibold">
                      {eur(monthly)}
                      <div className="text-[11px] font-normal text-[#888]">{t('perMonth')}</div>
                    </td>
                  </tr>
                )}
                {pkg && pkg.setup > 0 && (
                  <tr className="border-b border-[#eee]">
                    <td className="py-2">
                      {t('setup')} <span className="text-[#888]">· {t('once')}</span>
                    </td>
                    <td className="py-2 text-right">1</td>
                    <td className="py-2 text-right">{eur(pkg.setup)}</td>
                    <td className="py-2 text-right">{eur(pkg.setup)}</td>
                  </tr>
                )}
                {extras.map((e) => (
                  <tr key={e.en} className="border-b border-[#eee]">
                    <td className="py-2">
                      {e[lang]} <span className="text-[#888]">· {t('once')}</span>
                    </td>
                    <td className="py-2 text-right">{e.n}</td>
                    <td className="py-2 text-right">{eur(e.unit)}</td>
                    <td className="py-2 text-right">{eur(e.unit * e.n)}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="mt-5 flex justify-end">
              <table className="text-[13px]">
                <tbody>
                  <Sum label={`${t('monthly')} · ${t('net')}`} v={eur(monthly)} />
                  {withVat && <Sum label={`${t('monthly')} · ${t('gross')}`} v={eur(monthly * (1 + VAT))} muted />}
                  {once > 0 && <Sum label={`${t('once')} · ${t('net')}`} v={eur(once)} />}
                  {once > 0 && withVat && <Sum label={`${t('once')} · ${t('gross')}`} v={eur(once * (1 + VAT))} muted />}
                  {firstFree && <Sum label={`🎁 ${t('firstFree')}`} v={`− ${eur(monthly)}`} />}
                  <tr className="border-t-2 border-[#1a1a1a]">
                    <td className="pr-8 pt-2 font-semibold">{lang === 'de' ? 'Erste Rechnung' : 'First invoice'} ({t('net')})</td>
                    <td className="pt-2 text-right text-[16px] font-bold">{eur(firstInvoice)}</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p className="mt-1 text-right text-[11px] text-[#888]">{withVat ? t('vat') : TXT.noVat[lang]}</p>

            {note.trim() && <p className="mt-5 border-l-2 border-[#ff9900] pl-3 text-[#333]">{note}</p>}

            <div className="mt-6 flex flex-wrap gap-x-5 gap-y-1 text-[12px] text-[#333]">
              {pitch.promises[lang].filter(Boolean).map((p) => (
                <span key={p}>
                  <span className="text-[#ff9900]">✓</span> {p}
                </span>
              ))}
            </div>

            <div className="mt-14 grid grid-cols-2 gap-10 text-[11px] text-[#888]">
              <div className="border-t border-[#999] pt-1">{t('sign')}</div>
              <div className="border-t border-[#999] pt-1">
                {t('accept')} · {r?.name ?? ''}
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}

function Sum({ label, v, muted }: { label: string; v: string; muted?: boolean }) {
  return (
    <tr className={muted ? 'text-[#888]' : ''}>
      <td className="pr-8 py-0.5">{label}</td>
      <td className="py-0.5 text-right">{v}</td>
    </tr>
  )
}

function Toggle({ on, set, label }: { on: boolean; set: (v: boolean) => void; label: string }) {
  return (
    <label className="flex cursor-pointer items-center gap-2 text-[13px] text-zinc-300">
      <input type="checkbox" className="h-4 w-4 accent-[#ff9900]" checked={on} onChange={(e) => set(e.target.checked)} />
      {label}
    </label>
  )
}
