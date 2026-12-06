import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useData } from '../lib/data'
import { SITE_STYLES, styleById } from '../lib/siteStyles'
import type { Brief } from '../lib/sitePrompt'
import DemoSite, { type DemoContent } from '../components/DemoSite'
import { loadDraft } from '../components/studio/BriefBuilder'

/**
 * Full-screen example website to show a restaurant owner.
 *  ?name=&city=   show it with their name
 *  ?brief=1       use the brief you're filling in (colors, fonts, texts)
 *  ?project=<id>  use a saved project's brief
 */
export default function StudioPreview() {
  const { style: styleId = 'modern' } = useParams()
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const { sites } = useData()
  const [device, setDevice] = useState<'desktop' | 'phone'>(() => (window.innerWidth < 700 ? 'phone' : 'desktop'))
  const [chrome, setChrome] = useState(true)
  const style = styleById(styleId)

  const content: DemoContent = useMemo(() => {
    let b: Partial<Brief> | null = null
    if (params.get('brief')) b = loadDraft()
    const pid = params.get('project')
    if (pid) b = (sites.rows.find((s) => s.id === pid)?.brief as Partial<Brief>) ?? null
    const own = b && b.styleId === style.id // keep custom colors only on the style they were made for
    return {
      name: params.get('name') ?? b?.name,
      city: params.get('city') ?? b?.city,
      cuisine: b?.cuisine,
      tagline: own ? b?.tagline : undefined,
      story: own ? b?.story : undefined,
      colors: own ? b?.colors : undefined,
      headingFont: own ? b?.headingFont : undefined,
      bodyFont: own ? b?.bodyFont : undefined,
    }
  }, [params, sites.rows, style.id])

  const i = SITE_STYLES.findIndex((s) => s.id === style.id)
  const flip = (d: number) => navigate(`/studio/preview/${SITE_STYLES[(i + d + SITE_STYLES.length) % SITE_STYLES.length].id}?${params}`, { replace: true })

  useEffect(() => {
    document.title = `${content.name || style.sample.name} · preview`
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') flip(1)
      if (e.key === 'ArrowLeft') flip(-1)
      if (e.key === 'Escape') setChrome(true)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  return (
    <div className="fixed inset-0 z-30 overflow-y-auto" style={{ background: device === 'phone' ? '#0b0b0c' : style.colors.bg }}>
      {chrome ? (
        <div className="sticky top-0 z-10 flex items-center gap-2 border-b border-zinc-800 bg-zinc-950/90 px-3 py-2 text-sm text-zinc-200 backdrop-blur" style={{ paddingTop: 'max(0.5rem, env(safe-area-inset-top))' }}>
          <Link to="/studio?tab=styles" className="btn-ghost px-2 py-1.5">
            ← Studio
          </Link>
          <div className="mx-auto flex items-center gap-1">
            <button className="btn-ghost px-2.5 py-1.5" onClick={() => flip(-1)} aria-label="Previous style">
              ‹
            </button>
            <span className="min-w-[8.5rem] text-center font-medium">
              {style.name} <span className="text-zinc-500">{i + 1}/{SITE_STYLES.length}</span>
            </span>
            <button className="btn-ghost px-2.5 py-1.5" onClick={() => flip(1)} aria-label="Next style">
              ›
            </button>
          </div>
          <div className="hidden overflow-hidden rounded-lg border border-zinc-800 sm:flex">
            {(['desktop', 'phone'] as const).map((d) => (
              <button key={d} onClick={() => setDevice(d)} className={`px-3 py-1.5 ${device === d ? 'bg-zinc-800 text-white' : 'text-zinc-400'}`}>
                {d === 'desktop' ? '🖥' : '📱'}
              </button>
            ))}
          </div>
          <button className="btn-ghost px-2.5 py-1.5" onClick={() => setChrome(false)} title="Hide this bar (Esc brings it back)">
            ⤢
          </button>
        </div>
      ) : (
        <button
          onClick={() => setChrome(true)}
          className="fixed right-2 top-2 z-10 rounded-full bg-black/30 px-2.5 py-1 text-xs text-white/70 backdrop-blur hover:bg-black/60"
          style={{ top: 'max(0.5rem, env(safe-area-inset-top))' }}
        >
          •••
        </button>
      )}

      {device === 'desktop' || window.innerWidth < 700 ? (
        <DemoSite style={style} content={content} narrow={window.innerWidth < 700} />
      ) : (
        <div className="flex justify-center px-3 py-8">
          <div className="w-[390px] max-w-full overflow-hidden rounded-[44px] border-[10px] border-zinc-800 shadow-2xl">
            <div className="h-[780px] overflow-y-auto">
              <DemoSite style={style} content={content} narrow />
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
