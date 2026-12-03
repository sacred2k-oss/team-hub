import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import { useData } from '../lib/data'
import { formatDate, isOverdue } from '../lib/dates'
import { PRIORITIES, TASK_COLUMNS, type Task, type TaskStatus } from '../lib/types'
import { PageHeader, Spinner } from '../components/ui'
import { CalendarIcon, PlusIcon } from '../components/icons'
import Avatar from '../components/Avatar'
import TaskModal, { type TaskDraft } from '../components/TaskModal'
import Board from '../components/Board'

const taskColumn = (t: Task) => t.status
type Filters = { person: string; project: string } // 'all' | 'none' | email/id

const FILTER_KEY = 'tasks-filters'
function loadFilters(): Filters {
  try {
    const f = JSON.parse(localStorage.getItem(FILTER_KEY) || '')
    if (f && typeof f.person === 'string' && typeof f.project === 'string') return f
  } catch {
    /* ignore */
  }
  return { person: 'all', project: 'all' }
}

export default function Tasks() {
  const { me, members } = useAuth()
  const { tasks, projects } = useData()
  const [params, setParams] = useSearchParams()
  const [filters, setFilters] = useState<Filters>(() => {
    const f = loadFilters()
    const p = params.get('project')
    return p ? { ...f, project: p } : f
  })
  const [editing, setEditing] = useState<TaskDraft | null>(null)

  useEffect(() => {
    try {
      localStorage.setItem(FILTER_KEY, JSON.stringify(filters))
    } catch {
      /* ignore */
    }
    if (params.get('project')) setParams({}, { replace: true })
  }, [filters])

  const projectName = useMemo(() => new Map(projects.rows.map((p) => [p.id, p.name])), [projects.rows])

  const visible = useMemo(
    () =>
      tasks.rows.filter((t) => {
        if (filters.person === 'none' ? t.assignee : filters.person !== 'all' && t.assignee !== filters.person) return false
        if (filters.project === 'none' ? t.project_id : filters.project !== 'all' && t.project_id !== filters.project) return false
        return true
      }),
    [tasks.rows, filters],
  )

  const onlyMine = me && filters.person === me.email
  const specificProject = filters.project !== 'all' && filters.project !== 'none' ? filters.project : null
  const sortedProjects = [...projects.rows].sort((a, b) => a.name.localeCompare(b.name))

  return (
    <>
      <PageHeader
        title="Tasks"
        actions={
          <button className="btn-primary" onClick={() => setEditing({ status: 'todo', assignee: me?.email, project_id: specificProject })}>
            <PlusIcon className="h-4 w-4" /> New task
          </button>
        }
      />

      {/* Filters */}
      <div className="mb-5 flex flex-wrap items-center gap-2">
        <button
          className={`chip px-3 py-1.5 text-sm ${onlyMine ? 'bg-indigo-500 text-white' : 'bg-zinc-800 text-zinc-300'}`}
          onClick={() => setFilters((f) => ({ ...f, person: onlyMine ? 'all' : me!.email }))}
        >
          Only my tasks
        </button>
        <select
          className="select w-auto py-1.5 text-sm"
          value={filters.person}
          onChange={(e) => setFilters((f) => ({ ...f, person: e.target.value }))}
          aria-label="Filter by person"
        >
          <option value="all">Everyone</option>
          {members.map((m) => (
            <option key={m.email} value={m.email}>{m.display_name}</option>
          ))}
          <option value="none">Unassigned</option>
        </select>
        <select
          className="select w-auto max-w-[12rem] py-1.5 text-sm"
          value={filters.project}
          onChange={(e) => setFilters((f) => ({ ...f, project: e.target.value }))}
          aria-label="Filter by project"
        >
          <option value="all">All projects</option>
          {sortedProjects.map((p) => (
            <option key={p.id} value={p.id}>{p.name}</option>
          ))}
          <option value="none">No project</option>
        </select>
        {(filters.person !== 'all' || filters.project !== 'all') && (
          <button className="text-sm text-zinc-400 underline-offset-2 hover:underline" onClick={() => setFilters({ person: 'all', project: 'all' })}>
            Clear
          </button>
        )}
      </div>

      {tasks.loading ? (
        <Spinner />
      ) : (
        <Board
          columns={TASK_COLUMNS}
          items={visible}
          getColumn={taskColumn}
          renderCard={(t, dragging) => <TaskCard task={t} projectName={projectName} dragging={dragging} />}
          onMove={(id, column, position) => tasks.update(id, { status: column as TaskStatus, position })}
          onOpen={(t) => setEditing(t)}
          onAdd={(c) => setEditing({ status: c as TaskStatus, assignee: me?.email, project_id: specificProject })}
        />
      )}

      {editing && <TaskModal task={editing} onClose={() => setEditing(null)} />}
    </>
  )
}

function TaskCard({ task, projectName, dragging }: { task: Task; projectName: Map<string, string>; dragging?: boolean }) {
  const prio = PRIORITIES.find((p) => p.id === task.priority)!
  const overdue = task.status !== 'done' && isOverdue(task.due_date)
  const project = task.project_id ? projectName.get(task.project_id) : null
  return (
    <div
      className={`cursor-grab select-none rounded-xl border bg-zinc-900 p-3 active:cursor-grabbing ${
        dragging ? 'border-indigo-400 shadow-2xl' : 'border-zinc-800 hover:border-zinc-700'
      }`}
    >
      <div className="flex items-start gap-2">
        <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${prio.dot}`} title={`${prio.label} priority`} />
        <p className={`flex-1 text-sm leading-snug ${task.status === 'done' ? 'text-zinc-500 line-through' : ''}`}>{task.title}</p>
        <Avatar email={task.assignee} />
      </div>
      {(project || task.due_date) && (
        <div className="mt-2 flex flex-wrap items-center gap-1.5 pl-4">
          {project && <span className="chip max-w-[10rem] truncate bg-zinc-800 text-zinc-400">{project}</span>}
          {task.due_date && (
            <span className={`chip ${overdue ? 'bg-red-500/15 text-red-300' : 'bg-zinc-800 text-zinc-400'}`}>
              <CalendarIcon className="h-3 w-3" />
              {formatDate(task.due_date)}
            </span>
          )}
        </div>
      )}
    </div>
  )
}
