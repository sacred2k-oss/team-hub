import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import { useData } from '../lib/data'
import { T, usePitch, type Lang } from '../lib/pitch'
import { SITE_STYLES, styleById } from '../lib/siteStyles'
import { formatEUR } from '../lib/money'
import type { Intake } from '../lib/onboarding'
import DemoSite from '../components/DemoSite'
import ScaledFrame from '../components/ScaledFrame'
import BatLogo from '../components/BatLogo'

const W = 1280
const H = 720

/**
 * Full-screen client presentation for video calls (screen share).
 *   /present?r=<restaurant id>&lang=de
 * ← → or Space to move, F = full screen, Esc = back.
 */
export default function Present() {
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()
  const { members } = useAuth()
  const { restaurants, sites } = useData()
  const { pitch } = usePitch()
  const lang = (params.get('lang') as Lang) || pitch.defaultLang
  const r = restaurants.rows.find((x) => x.id === params.get('r')) ?? null
  const intake = (r?.intake as Partial<Intake> | null) ?? null
  const name = r?.name || (lang === 'de' ? 'Ihr Restaurant' : 'Your restaurant')
  const city = r?.city || ''
  const styleId = intake?.website?.style || 'trattoria'
  const portfolio = sites.rows.filter((s) => s.in_portfolio)
  const t = (x: { de: string; en: string }) => x[lang]

  const services = useMemo(() => {
    const chosen = intake?.services?.filter((s) => T.services[s]) ?? []
    return chosen.length ? chosen : ['website', 'google', 'reservations', 'nfc']
  }, [intake])

  // ---------- slides ----------
  const slides: { id: string; render: () => ReactNode }[] = [
    {
      id: 'cover',
      render: () => (
        <div className="flex h-full flex-col justify-between p-20">
          <div className="flex items-center gap-3 font-mono text-sm uppercase tracking-[0.25em] text-indigo-400">
            <span className="h-px w-12 bg-indigo-500" />
            {pitch.agencyName}
          </div>
          <div>
            {r && <div className="mb-4 font-mono text-lg uppercase tracking-[0.2em] text-zinc-500">{t(T.preparedFor)}</div>}
            <h1 className="text-[96px] font-semibold leading-[0.95] tracking-tight text-white">{name}</h1>
            <p className="mt-6 text-3xl text-zinc-400">{t(T.forYourRestaurant)}</p>
          </div>
          <div className="flex items-end justify-between font-mono text-sm text-zinc-500">
            <span>{members.map((m) => m.display_name).join(' · ')}</span>
            <span>{new Date().toLocaleDateString(lang === 'de' ? 'de-DE' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}</span>
          </div>
        </div>
      ),
    },
    {
      id: 'why',
      render: () => (
        <Slide kicker="01" title={t(T.whyTitle)}>
          <div className="mt-14 grid grid-cols-3 gap-8">
            {T.why[lang].map(([icon, h, p]) => (
              <div key={h} className="border-t-2 border-indigo-500 pt-6">
                <div className="text-5xl">{icon}</div>
                <h3 className="mt-5 text-3xl font-semibold text-white">{h}</h3>
                <p className="mt-3 text-xl leading-relaxed text-zinc-400">{p}</p>
              </div>
            ))}
          </div>
        </Slide>
      ),
    },
    {
      id: 'what',
      render: () => (
        <Slide kicker="02" title={`${t(T.whatTitle)} ${name}`}>
          <div className={`mt-12 grid gap-px bg-zinc-800 ${services.length > 4 ? 'grid-cols-3' : 'grid-cols-2'}`}>
            {services.map((s, i) => {
              const [h, p] = T.services[s][lang]
              return (
                <div key={s} className="bg-black p-8">
                  <div className="font-mono text-sm text-indigo-500">{String(i + 1).padStart(2, '0')}</div>
                  <h3 className="mt-2 text-3xl font-semibold text-white">{h}</h3>
                  <p className="mt-2 text-lg leading-relaxed text-zinc-400">{p}</p>
                </div>
              )
            })}
          </div>
        </Slide>
      ),
    },
    {
      id: 'preview',
      render: () => (
        <div className="flex h-full">
          <div className="flex w-[380px] shrink-0 flex-col justify-center p-14">
            <Kicker>03</Kicker>
            <h2 className="text-5xl font-semibold leading-tight text-white">{t(T.previewTitle)}</h2>
            <p className="mt-5 text-xl leading-relaxed text-zinc-400">{t(T.previewSub)}</p>
            <p className="mt-8 font-mono text-sm uppercase tracking-widest text-indigo-400">{styleById(styleId).name}</p>
          </div>
          <div className="flex-1 overflow-hidden border-l border-zinc-800 bg-zinc-950 p-6">
            <div className="h-full overflow-hidden border border-zinc-800">
              <ScaledFrame width={1280} height={672} scroll>
                <DemoSite style={styleById(styleId)} content={{ name, city: city || 'Berlin' }} />
              </ScaledFrame>
            </div>
          </div>
        </div>
      ),
    },
    {
      id: 'styles',
      render: () => (
        <Slide kicker="04" title={t(T.stylesTitle)}>
          <div className="mt-10 grid grid-cols-4 gap-5">
            {SITE_STYLES.filter((s) => s.id !== styleId)
              .slice(0, 3)
              .concat(styleById(styleId))
              .reverse()
              .map((s) => (
                <figure key={s.id} className="m-0">
                  <div className={`overflow-hidden border ${s.id === styleId ? 'border-indigo-500' : 'border-zinc-800'}`}>
                    <ScaledFrame width={1200} height={400}>
                      <DemoSite style={s} content={{ name, city: city || 'Berlin' }} />
                    </ScaledFrame>
                  </div>
                  <figcaption className="mt-3 flex items-center justify-between text-xl font-semibold text-white">
                    {s.name}
                    {s.id === styleId && <span className="font-mono text-xs uppercase tracking-widest text-indigo-400">●</span>}
                  </figcaption>
                </figure>
              ))}
          </div>
        </Slide>
      ),
    },
    ...(portfolio.length
      ? [
          {
            id: 'work',
            render: () => (
              <Slide kicker="05" title={t(T.workTitle)}>
                <div className="mt-10 grid grid-cols-3 gap-5">
                  {portfolio.slice(0, 6).map((p) => {
                    const b = p.brief as { name?: string; city?: string; colors?: never; headingFont?: string; bodyFont?: string }
                    return (
                      <figure key={p.id} className="m-0">
                        <div className="overflow-hidden border border-zinc-800">
                          <ScaledFrame width={1200} height={portfolio.length > 3 ? 160 : 300}>
                            <DemoSite style={styleById(p.style)} content={{ name: b.name, city: b.city, colors: b.colors, headingFont: b.headingFont, bodyFont: b.bodyFont }} />
                          </ScaledFrame>
                        </div>
                        <figcaption className="mt-2 text-lg font-semibold text-white">{b.name || p.name}</figcaption>
                        {p.live_url && <p className="font-mono text-sm text-indigo-400">{p.live_url.replace(/^https?:\/\//, '')}</p>}
                      </figure>
                    )
                  })}
                </div>
              </Slide>
            ),
          },
        ]
      : []),
    {
      id: 'how',
      render: () => (
        <Slide kicker={portfolio.length ? '06' : '05'} title={t(T.howTitle)}>
          <div className="relative mt-16 grid grid-cols-4 gap-6">
            <div className="absolute left-0 right-0 top-[11px] h-px bg-zinc-700" />
            {T.steps[lang].map(([when, h, p], i) => (
              <div key={h} className="relative">
                <div className={`h-6 w-6 border-2 ${i === 3 ? 'border-indigo-500 bg-indigo-500' : 'border-indigo-500 bg-black'}`} />
                <div className="mt-6 font-mono text-base uppercase tracking-widest text-indigo-400">{when}</div>
                <h3 className="mt-2 text-3xl font-semibold text-white">{h}</h3>
                <p className="mt-2 text-lg leading-relaxed text-zinc-400">{p}</p>
              </div>
            ))}
          </div>
          {intake?.golive && (
            <p className="mt-14 font-mono text-lg text-zinc-500">
              Go-live: <span className="text-indigo-400">{new Date(intake.golive).toLocaleDateString(lang === 'de' ? 'de-DE' : 'en-GB', { day: 'numeric', month: 'long' })}</span>
            </p>
          )}
        </Slide>
      ),
    },
    {
      id: 'prices',
      render: () => (
        <Slide compact kicker={portfolio.length ? '07' : '06'} title={t(T.pricesTitle)}>
          <div className="mt-6 grid grid-cols-3 gap-5">
            {pitch.packages.map((p) => {
              const hl = r ? Number(r.monthly_price) === p.price : p.recommended
              return (
                <div key={p.id} className={`relative flex flex-col border px-6 pb-5 pt-6 ${hl ? 'border-indigo-500 bg-indigo-500/[0.06]' : 'border-zinc-800'}`}>
                  {hl && (
                    <span className="absolute -top-3 left-7 bg-indigo-500 px-2 py-0.5 font-mono text-xs font-bold uppercase tracking-widest text-black">
                      {r && Number(r.monthly_price) === p.price ? name : t(T.recommended)}
                    </span>
                  )}
                  <div className="font-mono text-lg uppercase tracking-[0.2em] text-indigo-400">{p.name}</div>
                  <div className="mt-3 flex items-baseline gap-2">
                    <span className="font-mono text-5xl font-semibold text-white">{p.price.toLocaleString(lang === 'de' ? 'de-DE' : 'en-GB')}<span className="ml-1 text-3xl">€</span></span>
                    <span className="text-lg text-zinc-500">{t(T.perMonth)}</span>
                  </div>
                  <div className="mt-1 font-mono text-sm text-zinc-500">
                    {t(T.setupFee)}: {p.setup ? formatEUR(p.setup) : t(T.free)}
                  </div>
                  <ul className="mt-4 space-y-1.5 text-[15px] leading-snug text-zinc-300">
                    {p.features[lang].filter(Boolean).map((f) => (
                      <li key={f} className="flex gap-3">
                        <span className="text-indigo-500">✓</span>
                        {f}
                      </li>
                    ))}
                  </ul>
                </div>
              )
            })}
          </div>
          <div className="mt-4 flex items-start justify-between gap-8 font-mono text-sm">
            {pitch.extras.length > 0 && (
              <div className="flex flex-wrap gap-x-6 gap-y-1 text-zinc-400">
                <span className="uppercase tracking-widest text-zinc-600">{t(T.extrasTitle)}:</span>
                {pitch.extras.map((e) => (
                  <span key={e.en}>
                    {e[lang]} <span className="text-indigo-400">{e.price}</span>
                  </span>
                ))}
              </div>
            )}
            <span className="shrink-0 text-zinc-600">{t(T.allPrices)}</span>
          </div>
        </Slide>
      ),
    },
    {
      id: 'next',
      render: () => (
        <div className="flex h-full">
          <div className="flex flex-1 flex-col justify-center p-20">
            <Kicker>{portfolio.length ? '08' : '07'}</Kicker>
            <h2 className="text-6xl font-semibold text-white">{t(T.nextTitle)}</h2>
            <ol className="mt-10 space-y-5">
              {T.next[lang].map((s, i) => (
                <li key={s} className="flex items-center gap-6 text-3xl text-zinc-200">
                  <span className="flex h-12 w-12 items-center justify-center bg-indigo-500 font-mono text-xl font-bold text-black">{i + 1}</span>
                  {s}
                </li>
              ))}
            </ol>
            <div className="mt-12 flex flex-wrap gap-3">
              {pitch.promises[lang].filter(Boolean).map((p) => (
                <span key={p} className="border border-zinc-700 px-4 py-2 font-mono text-base text-zinc-300">
                  ✓ {p}
                </span>
              ))}
            </div>
          </div>
          <div className="flex w-[420px] shrink-0 flex-col justify-center border-l border-zinc-800 bg-zinc-950 p-14">
            <BatLogo className="mb-8 h-auto w-16 text-indigo-500" />
            <div className="text-4xl font-semibold text-white">{t(T.thanks)}</div>
            <p className="mt-2 text-xl text-zinc-400">{t(T.questions)}</p>
            <div className="mt-10 space-y-3 font-mono text-lg">
              <div className="text-white">{pitch.agencyName}</div>
              {members.map((m) => (
                <div key={m.email} className="text-zinc-400">
                  {m.display_name}
                </div>
              ))}
              {pitch.phone && <div className="text-indigo-400">{pitch.phone}</div>}
              {pitch.email && <div className="text-indigo-400">{pitch.email}</div>}
              {pitch.website && <div className="text-indigo-400">{pitch.website}</div>}
            </div>
          </div>
        </div>
      ),
    },
  ]

  // ---------- navigation ----------
  const [i, setI] = useState(0)
  const last = slides.length - 1
  const go = useCallback((n: number) => setI(Math.max(0, Math.min(last, n))), [last])
  const exit = useCallback(() => {
    if (document.fullscreenElement) void document.exitFullscreen()
    if ((window.history.state?.idx ?? 0) > 0) navigate(-1)
    else navigate('/pitch')
  }, [navigate])
  const fullscreen = () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.())
  const setLang = (l: Lang) => {
    const p = new URLSearchParams(params)
    p.set('lang', l)
    setParams(p, { replace: true })
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (['ArrowRight', 'PageDown', ' ', 'Enter'].includes(e.key)) {
        e.preventDefault()
        go(i + 1)
      } else if (['ArrowLeft', 'PageUp', 'Backspace'].includes(e.key)) {
        e.preventDefault()
        go(i - 1)
      } else if (e.key === 'Home') go(0)
      else if (e.key === 'End') go(last)
      else if (e.key === 'f' || e.key === 'F') void fullscreen()
      else if (e.key === 'l' || e.key === 'L') setLang(lang === 'de' ? 'en' : 'de')
      else if (e.key === 'Escape' && !document.fullscreenElement) exit()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  useEffect(() => {
    document.title = `${name} · ${pitch.agencyName}`
  }, [name, pitch.agencyName])

  // Scale the 1280×720 stage to fit any screen.
  const [scale, setScale] = useState(1)
  useEffect(() => {
    const fit = () => setScale(Math.min(window.innerWidth / W, window.innerHeight / H))
    fit()
    window.addEventListener('resize', fit)
    return () => window.removeEventListener('resize', fit)
  }, [])

  // Control bar shows when the mouse moves, then hides (clean screen share).
  const [bar, setBar] = useState(true)
  const timer = useRef<number>()
  const poke = () => {
    setBar(true)
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setBar(false), 2500)
  }
  useEffect(() => {
    poke()
    return () => window.clearTimeout(timer.current)
  }, [])

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black" onMouseMove={poke} style={{ cursor: bar ? 'default' : 'none' }}>
      <div
        className="relative shrink-0 overflow-hidden bg-black font-sans text-zinc-100"
        style={{ width: W, height: H, transform: `scale(${scale})`, transformOrigin: 'center' }}
        onClick={(e) => {
          const x = e.clientX / window.innerWidth
          if ((e.target as HTMLElement).closest('a,button')) return
          go(x < 0.3 ? i - 1 : i + 1)
        }}
      >
        <div key={slides[i].id + lang} className="page-in h-full">
          {slides[i].render()}
        </div>
        {/* footer line */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-center justify-between px-10 pb-5 font-mono text-xs uppercase tracking-[0.2em] text-zinc-600">
          <span>{i > 0 ? `${pitch.agencyName} · ${name}` : ''}</span>
          <span>
            {String(i + 1).padStart(2, '0')} / {String(slides.length).padStart(2, '0')}
          </span>
        </div>
        <div className="absolute inset-x-0 bottom-0 h-[3px] bg-zinc-900">
          <div className="h-full bg-indigo-500 transition-all duration-300" style={{ width: `${((i + 1) / slides.length) * 100}%` }} />
        </div>
      </div>

      {/* Controls (hide after 2.5 s without mouse movement) */}
      <div
        className={`fixed bottom-4 left-1/2 flex -translate-x-1/2 items-center gap-px border border-zinc-800 bg-zinc-950 font-mono text-xs transition-opacity duration-300 ${bar ? 'opacity-100' : 'pointer-events-none opacity-0'}`}
      >
        <CtrlBtn onClick={exit}>✕ Exit</CtrlBtn>
        <CtrlBtn onClick={() => go(i - 1)}>←</CtrlBtn>
        <div className="flex items-center gap-1 px-3">
          {slides.map((s, n) => (
            <button key={s.id} onClick={() => go(n)} className={`h-2 w-2 ${n === i ? 'bg-indigo-500' : 'bg-zinc-700 hover:bg-zinc-500'}`} aria-label={`Slide ${n + 1}`} />
          ))}
        </div>
        <CtrlBtn onClick={() => go(i + 1)}>→</CtrlBtn>
        <CtrlBtn onClick={() => setLang(lang === 'de' ? 'en' : 'de')}>{lang === 'de' ? 'DE → EN' : 'EN → DE'}</CtrlBtn>
        <CtrlBtn onClick={() => void fullscreen()}>⛶ Full screen</CtrlBtn>
      </div>
    </div>
  )
}

function Slide({ kicker, title, children, compact = false }: { kicker: string; title: string; children: ReactNode; compact?: boolean }) {
  return (
    <div className={`h-full px-20 pb-16 ${compact ? 'pt-12' : 'pt-16'}`}>
      <Kicker>{kicker}</Kicker>
      <h2 className={`${compact ? 'text-5xl' : 'text-6xl'} font-semibold leading-tight tracking-tight text-white`}>{title}</h2>
      {children}
    </div>
  )
}

function Kicker({ children }: { children: ReactNode }) {
  return (
    <div className="mb-4 flex items-center gap-3 font-mono text-base text-indigo-500">
      {children}
      <span className="h-px w-16 bg-indigo-500" />
    </div>
  )
}

function CtrlBtn({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <button onClick={onClick} className="px-3 py-2 text-zinc-300 hover:bg-indigo-500 hover:text-black">
      {children}
    </button>
  )
}
