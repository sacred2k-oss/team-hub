import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useData } from '../lib/data'
import { useToast } from '../lib/toast'
import { copyText } from '../lib/templates'
import { SITE_STYLES, styleById } from '../lib/siteStyles'
import { applyStyle } from '../lib/sitePrompt'
import { SITE_STATUSES, type SiteProject, type SiteStatus } from '../lib/types'
import { PageHeader, Spinner } from '../components/ui'
import BriefBuilder, { DRAFT_KEY, loadDraft } from '../components/studio/BriefBuilder'
import DemoSite from '../components/DemoSite'
import ScaledFrame from '../components/ScaledFrame'
import UpgradeHint from '../components/UpgradeHint'

const TABS = [
  { id: 'builder', label: 'Prompt builder' },
  { id: 'styles', label: 'Style gallery' },
  { id: 'projects', label: 'Projects' },
] as const
type Tab = (typeof TABS)[number]['id']

/** Website Studio: build prompts for restaurant websites, show example styles, track projects. */
export default function Studio() {
  const [params, setParams] = useSearchParams()
  const tab = (params.get('tab') as Tab) || 'builder'
  const projectId = params.get('project')
  const { sites } = useData()
  const go = (t: Tab, extra: Record<string, string> = {}) => setParams({ tab: t, ...extra })

  return (
    <>
      <PageHeader title="Website studio" subtitle="Fill in the blanks, get the perfect prompt, show customers what they'll get." />
      <div className="mb-5 flex gap-px overflow-x-auto border border-zinc-800 bg-zinc-800">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => go(t.id)}
            className={`flex-1 whitespace-nowrap px-3 py-2 font-mono text-[12px] uppercase tracking-wider transition ${tab === t.id ? 'bg-indigo-500 text-black' : 'bg-black text-zinc-400 hover:text-zinc-200'}`}
          >
            {t.label}
            {t.id === 'projects' && sites.rows.length > 0 && <span className="ml-1.5 text-xs text-zinc-500">{sites.rows.length}</span>}
          </button>
        ))}
      </div>

      {tab === 'builder' && <BriefBuilder key={projectId ?? 'draft'} projectId={projectId} onSaved={(id) => go('builder', { project: id })} />}
      {tab === 'styles' && <Gallery onUse={() => go('builder')} />}
      {tab === 'projects' && <Projects onOpen={(id) => go('builder', { project: id })} />}
    </>
  )
}

// ---------------------------------------------------------------------------

function Gallery({ onUse }: { onUse: () => void }) {
  const { restaurants } = useData()
  const [forId, setForId] = useState('')
  const r = restaurants.rows.find((x) => x.id === forId)
  const q = r ? `?${new URLSearchParams({ name: r.name, city: r.city })}` : ''

  return (
    <>
      <div className="card mb-5 flex flex-wrap items-center gap-3 text-sm">
        <span className="text-zinc-300">Show the examples with a customer's own name:</span>
        <select className="select w-auto flex-1 py-2 text-sm sm:max-w-xs" value={forId} onChange={(e) => setForId(e.target.value)}>
          <option value="">Example names</option>
          {[...restaurants.rows]
            .filter((x) => x.stage !== 'lost')
            .sort((a, b) => a.name.localeCompare(b.name))
            .map((x) => (
              <option key={x.id} value={x.id}>
                {x.name}
              </option>
            ))}
        </select>
        <span className="text-xs text-zinc-500">Tip: open one full-screen on your phone or tablet and hand it to the owner.</span>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        {SITE_STYLES.map((s) => (
          <article key={s.id} className="card overflow-hidden p-0">
            <a href={`#/studio/preview/${s.id}${q}`} target="_blank" rel="noreferrer" className="group relative block">
              <ScaledFrame width={1200} height={300}>
                <DemoSite style={s} content={r ? { name: r.name, city: r.city } : {}} />
              </ScaledFrame>
              <span className="absolute inset-0 flex items-center justify-center bg-black/0 text-sm font-medium text-white opacity-0 transition group-hover:bg-black/40 group-hover:opacity-100">
                Open full preview ↗
              </span>
            </a>
            <div className="p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="font-display text-xl font-semibold">{s.name}</h2>
                  <p className="text-sm text-zinc-400">{s.short}</p>
                </div>
                <div className="flex shrink-0 overflow-hidden border border-zinc-800">
                  {[s.colors.bg, s.colors.primary, s.colors.accent].map((c) => (
                    <span key={c} className="h-6 w-5" style={{ background: c }} />
                  ))}
                </div>
              </div>
              <p className="mt-2 text-xs text-zinc-500">
                Good for: {s.goodFor} · {s.fonts.heading} + {s.fonts.body}
              </p>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <a className="btn-ghost border border-zinc-800" href={`#/studio/preview/${s.id}${q}`} target="_blank" rel="noreferrer">
                  📱 Present
                </a>
                <button
                  className="btn-primary"
                  onClick={() => {
                    const draft = applyStyle(loadDraft(), s.id)
                    const withName = r ? { ...draft, name: r.name, city: r.city, restaurantId: r.id } : draft
                    try {
                      localStorage.setItem(DRAFT_KEY, JSON.stringify(withName))
                    } catch {
                      /* ignore */
                    }
                    onUse()
                  }}
                >
                  Use this style →
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>
    </>
  )
}

// ---------------------------------------------------------------------------

function Projects({ onOpen }: { onOpen: (id: string) => void }) {
  const { sites, restaurants } = useData()
  const navigate = useNavigate()

  if (sites.missing) return <UpgradeHint what="Saving website projects" file="upgrade-2-website-studio.sql" />
  if (sites.loading) return <Spinner />

  const list = [...sites.rows].sort((a, b) => b.updated_at.localeCompare(a.updated_at))
  const inPortfolio = list.filter((p) => p.in_portfolio).length

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-2 text-sm">
        {SITE_STATUSES.map((s) => (
          <span key={s.id} className={`chip px-2.5 py-1 ${s.chip}`}>
            {s.label}: {list.filter((p) => p.status === s.id).length}
          </span>
        ))}
        <span className="chip ml-auto bg-indigo-500/15 px-2.5 py-1 text-indigo-200">⭐ {inPortfolio} in portfolio</span>
      </div>

      {list.length === 0 ? (
        <div className="card py-10 text-center text-sm text-zinc-400">
          No website projects yet.
          <button className="mx-auto mt-3 block text-indigo-300 hover:underline" onClick={() => navigate('/studio?tab=builder')}>
            Fill in a brief and press “Save as project” →
          </button>
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {list.map((p) => (
            <ProjectCard key={p.id} p={p} restaurantName={restaurants.rows.find((r) => r.id === p.restaurant_id)?.name} onOpen={() => onOpen(p.id)} />
          ))}
        </div>
      )}
    </>
  )
}

function ProjectCard({ p, restaurantName, onOpen }: { p: SiteProject; restaurantName?: string; onOpen: () => void }) {
  const { sites, restaurants } = useData()
  const toast = useToast()
  const s = styleById(p.style)
  const brief = p.brief as { name?: string; city?: string; colors?: typeof s.colors; headingFont?: string; bodyFont?: string; tagline?: string }
  const r = restaurants.rows.find((x) => x.id === p.restaurant_id)

  return (
    <article className="card overflow-hidden p-0">
      <button className="block w-full text-left" onClick={onOpen}>
        <ScaledFrame width={1200} height={180}>
          <DemoSite style={s} content={{ name: brief.name, city: brief.city, colors: brief.colors, headingFont: brief.headingFont, bodyFont: brief.bodyFont, tagline: brief.tagline }} />
        </ScaledFrame>
      </button>
      <div className="space-y-3 p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h3 className="truncate font-medium">{p.name}</h3>
            <p className="text-xs text-zinc-500">
              {s.name}
              {restaurantName ? ` · ${restaurantName}` : ''} · updated {new Date(p.updated_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}
            </p>
          </div>
          <select
            className={`select w-auto shrink-0 py-1 pl-2.5 text-xs ${SITE_STATUSES.find((x) => x.id === p.status)?.chip}`}
            value={p.status}
            onChange={(e) => sites.update(p.id, { status: e.target.value as SiteStatus })}
          >
            {SITE_STATUSES.map((x) => (
              <option key={x.id} value={x.id}>
                {x.label}
              </option>
            ))}
          </select>
        </div>

        <UrlField label="Preview link (to show the customer)" value={p.preview_url} onSave={(v) => sites.update(p.id, { preview_url: v })} />
        <UrlField label="Live website" value={p.live_url} onSave={(v) => sites.update(p.id, { live_url: v })} />

        <label className="flex cursor-pointer items-center justify-between gap-3 border border-zinc-800 px-3 py-2 text-sm">
          <span>
            ⭐ Show in our portfolio
            <span className="block text-[11px] text-zinc-500">Only finished sites you're proud of. Ask the owner first.</span>
          </span>
          <input type="checkbox" className="h-5 w-5 accent-[#ff9900]" checked={p.in_portfolio} onChange={(e) => sites.update(p.id, { in_portfolio: e.target.checked })} />
        </label>

        <div className="grid grid-cols-3 gap-2">
          <button className="btn-ghost border border-zinc-800 px-2 text-xs" onClick={onOpen}>
            ✏️ Brief
          </button>
          <button
            className="btn-ghost border border-zinc-800 px-2 text-xs"
            onClick={async () => {
              if (await copyText(p.prompt)) toast('📋 Prompt copied')
            }}
          >
            📋 Prompt
          </button>
          <a
            className="btn-ghost border border-zinc-800 px-2 text-xs"
            href={`#/studio/preview/${p.style}?${new URLSearchParams({ project: p.id })}`}
            target="_blank"
            rel="noreferrer"
          >
            📱 Present
          </a>
        </div>
        <div className="flex items-center justify-between text-xs">
          {r ? (
            <Link to="/pipeline" className="text-zinc-500 hover:text-zinc-300">
              {r.name} in pipeline →
            </Link>
          ) : (
            <span />
          )}
          <button
            className="text-zinc-600 hover:text-red-300"
            onClick={() => {
              if (confirm(`Delete "${p.name}"?`)) void sites.remove(p.id)
            }}
          >
            Delete
          </button>
        </div>
      </div>
    </article>
  )
}

function UrlField({ label, value, onSave }: { label: string; value: string; onSave: (v: string) => void }) {
  const [v, setV] = useState(value)
  return (
    <label className="block">
      <span className="mb-1 block text-xs text-zinc-400">{label}</span>
      <div className="flex gap-2">
        <input
          className="input py-2 text-sm"
          placeholder="https://…"
          value={v}
          onChange={(e) => setV(e.target.value)}
          onBlur={() => v !== value && onSave(v.trim())}
        />
        {value && (
          <a className="btn-ghost shrink-0 border border-zinc-800 px-3" href={value} target="_blank" rel="noreferrer">
            ↗
          </a>
        )}
      </div>
    </label>
  )
}
