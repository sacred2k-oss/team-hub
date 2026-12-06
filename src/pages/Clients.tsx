import { Link } from 'react-router-dom'
import { useData } from '../lib/data'
import { useUI } from '../lib/ui'
import { formatDate } from '../lib/dates'
import { formatEUR } from '../lib/money'
import { PageHeader, Spinner } from '../components/ui'
import OnboardingPanel from '../components/OnboardingPanel'

/** Paying restaurants = clients. Onboarding progress and what's next for each. */
export default function Clients() {
  const { restaurants, tasks, sites } = useData()
  const ui = useUI()
  const clients = restaurants.rows
    .filter((r) => r.stage === 'paying' || r.intake)
    .sort((a, b) => (b.start_date ?? '').localeCompare(a.start_date ?? ''))
  const progress = (id: string) => {
    const l = tasks.rows.filter((t) => t.restaurant_id === id)
    return l.length ? l.filter((t) => t.status === 'done').length / l.length : -1
  }
  const notStarted = clients.filter((r) => progress(r.id) < 0 && !r.intake)
  const mrr = clients.filter((r) => r.stage === 'paying').reduce((s, r) => s + Number(r.monthly_price), 0)

  return (
    <>
      <PageHeader
        title="Clients"
        subtitle={`${clients.length} restaurant${clients.length === 1 ? '' : 's'} · ${formatEUR(mrr)} / month`}
        actions={
          <Link to="/pipeline" className="btn-ghost border border-zinc-800">
            Pipeline →
          </Link>
        }
      />

      {notStarted.length > 0 && (
        <div className="card mb-5 border-indigo-400/40 bg-indigo-500/5 text-sm">
          🚀 <b>{notStarted.map((r) => r.name).join(', ')}</b> {notStarted.length === 1 ? 'is' : 'are'} not onboarded yet. Tap “Onboard this client” to ask what they want and get their to-do list.
        </div>
      )}

      {restaurants.loading ? (
        <Spinner />
      ) : clients.length === 0 ? (
        <div className="card py-10 text-center text-sm text-zinc-400">
          No clients yet. When a restaurant moves to <b>Paying</b> in the pipeline, it shows up here and you can onboard it.
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {clients.map((r) => {
            const site = sites.rows.find((s) => s.restaurant_id === r.id)
            return (
              <article key={r.id} className="card">
                <div className="mb-3 flex items-start justify-between gap-3">
                  <button className="min-w-0 text-left" onClick={() => ui.openRestaurant(r)}>
                    <h2 className="truncate font-display text-xl font-semibold hover:text-indigo-200">{r.name}</h2>
                    <p className="text-xs text-zinc-500">
                      {[r.city, r.contact_person, r.start_date && `client since ${formatDate(r.start_date)}`].filter(Boolean).join(' · ')}
                    </p>
                  </button>
                  <span className="shrink-0 font-semibold tabular-nums text-emerald-300">{formatEUR(Number(r.monthly_price))}</span>
                </div>
                <OnboardingPanel restaurant={r} compact />
                <div className="mt-3 flex flex-wrap gap-2 text-xs">
                  <button className="btn-ghost border border-zinc-800 px-3 py-1.5 text-xs" onClick={() => ui.openRestaurant(r)}>
                    Open
                  </button>
                  {(r.intake || progress(r.id) >= 0) && (
                    <button className="btn-ghost border border-zinc-800 px-3 py-1.5 text-xs" onClick={() => ui.openOnboarding(r)}>
                      🚀 Ask again
                    </button>
                  )}
                  <Link to={site ? `/studio?tab=builder&project=${site.id}` : '/studio?tab=builder'} className="btn-ghost border border-zinc-800 px-3 py-1.5 text-xs">
                    🌐 {site ? 'Website project' : 'Start website brief'}
                  </Link>
                  <Link to={`/present?r=${r.id}`} className="btn-ghost border border-zinc-800 px-3 py-1.5 text-xs">
                    ▶ Present
                  </Link>
                  {r.phone && (
                    <a className="btn-ghost border border-zinc-800 px-3 py-1.5 text-xs" href={`tel:${r.phone.replace(/\s/g, '')}`}>
                      📞 Call
                    </a>
                  )}
                </div>
              </article>
            )
          })}
        </div>
      )}
    </>
  )
}
