import { useMemo, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { useData } from '../lib/data'
import { PROJECT_STATUSES, type Project, type ProjectStatus } from '../lib/types'
import { PageHeader, Spinner } from '../components/ui'
import { PlusIcon } from '../components/icons'
import Modal from '../components/Modal'

const STATUS_ORDER: Record<ProjectStatus, number> = { active: 0, idea: 1, paused: 2, done: 3 }

export default function Projects() {
  const { projects, tasks } = useData()
  const [editing, setEditing] = useState<Partial<Project> | null>(null)
  const navigate = useNavigate()

  // Count tasks per project: total and done.
  const stats = useMemo(() => {
    const m = new Map<string, { total: number; done: number; open: number }>()
    for (const t of tasks.rows) {
      if (!t.project_id) continue
      const s = m.get(t.project_id) ?? { total: 0, done: 0, open: 0 }
      s.total++
      if (t.status === 'done') s.done++
      else s.open++
      m.set(t.project_id, s)
    }
    return m
  }, [tasks.rows])

  const sorted = [...projects.rows].sort(
    (a, b) => STATUS_ORDER[a.status] - STATUS_ORDER[b.status] || a.created_at.localeCompare(b.created_at),
  )

  return (
    <>
      <PageHeader
        title="Projects"
        actions={
          <button className="btn-primary" onClick={() => setEditing({ status: 'active' })}>
            <PlusIcon className="h-4 w-4" /> New project
          </button>
        }
      />

      {projects.loading ? (
        <Spinner />
      ) : sorted.length === 0 ? (
        <div className="card text-sm text-zinc-400">No projects yet.</div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {sorted.map((p) => {
            const s = stats.get(p.id) ?? { total: 0, done: 0, open: 0 }
            const pct = s.total ? Math.round((s.done / s.total) * 100) : 0
            const status = PROJECT_STATUSES.find((x) => x.id === p.status)!
            return (
              <article key={p.id} className="card flex flex-col">
                <div className="mb-2 flex items-start justify-between gap-2">
                  <h2 className="font-semibold leading-snug">{p.name}</h2>
                  <span className={`chip shrink-0 ${status.cls}`}>{status.label}</span>
                </div>
                {p.description && <p className="mb-3 text-sm leading-relaxed text-zinc-400">{p.description}</p>}
                {p.notes && (
                  <p className="mb-3 line-clamp-3 whitespace-pre-line rounded-lg bg-zinc-950/60 p-2.5 text-xs leading-relaxed text-zinc-400">
                    {p.notes}
                  </p>
                )}

                <div className="mt-auto pt-2">
                  <div className="mb-1.5 flex justify-between text-xs text-zinc-400">
                    <span>
                      {s.done}/{s.total} tasks done
                    </span>
                    <span className="font-medium text-zinc-200">{pct}%</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-zinc-800" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
                    <div className="h-full rounded-full bg-indigo-500 transition-all" style={{ width: `${pct}%` }} />
                  </div>
                  <div className="mt-3 flex gap-2">
                    <button className="btn-ghost flex-1 border border-zinc-800 py-2" onClick={() => navigate(`/tasks?project=${p.id}`)}>
                      Tasks{s.open ? ` (${s.open} open)` : ''}
                    </button>
                    <button className="btn-ghost flex-1 border border-zinc-800 py-2" onClick={() => setEditing(p)}>
                      Edit
                    </button>
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      )}

      {editing && <ProjectModal project={editing} onClose={() => setEditing(null)} />}
    </>
  )
}

function ProjectModal({ project, onClose }: { project: Partial<Project>; onClose: () => void }) {
  const { projects } = useData()
  const isNew = !project.id
  const [form, setForm] = useState({
    name: project.name ?? '',
    status: project.status ?? 'active',
    description: project.description ?? '',
    notes: project.notes ?? '',
  })
  const [saving, setSaving] = useState(false)

  async function save(e: FormEvent) {
    e.preventDefault()
    if (!form.name.trim()) return
    setSaving(true)
    const values = { ...form, name: form.name.trim() }
    const ok = isNew ? !!(await projects.insert(values)) : await projects.update(project.id!, values)
    setSaving(false)
    if (ok) onClose()
  }

  async function del() {
    if (!project.id) return
    if (!confirm(`Delete "${project.name}"? Its tasks are kept but will have no project.`)) return
    if (await projects.remove(project.id)) onClose()
  }

  return (
    <Modal
      title={isNew ? 'New project' : 'Edit project'}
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
          <button type="submit" form="project-form" className="btn-primary" disabled={saving || !form.name.trim()}>
            {saving ? 'Saving…' : 'Save'}
          </button>
        </>
      }
    >
      <form id="project-form" onSubmit={save} className="space-y-4">
        <div>
          <label className="label" htmlFor="p-name">Name</label>
          <input id="p-name" className="input" autoFocus={isNew} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        </div>
        <div>
          <span className="label">Status</span>
          <div className="grid grid-cols-4 gap-1 rounded-xl bg-zinc-950 p-1">
            {PROJECT_STATUSES.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setForm({ ...form, status: s.id })}
                className={`rounded-lg py-2 text-sm transition ${form.status === s.id ? 'bg-zinc-800 text-white' : 'text-zinc-400'}`}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>
        <div>
          <label className="label" htmlFor="p-desc">Short description</label>
          <textarea id="p-desc" rows={2} className="input" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
        </div>
        <div>
          <label className="label" htmlFor="p-notes">Notes</label>
          <textarea id="p-notes" rows={5} className="input" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
        </div>
      </form>
    </Modal>
  )
}
