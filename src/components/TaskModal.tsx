import { useState, type FormEvent } from 'react'
import Modal from './Modal'
import { useAuth } from '../lib/auth'
import { useData } from '../lib/data'
import { PRIORITIES, TASK_COLUMNS, type Task } from '../lib/types'

export type TaskDraft = Partial<Task>

/** Create or edit a task. Pass a task with an id to edit, without one to create. */
export default function TaskModal({ task, onClose }: { task: TaskDraft; onClose: () => void }) {
  const { members } = useAuth()
  const { projects, tasks } = useData()
  const isNew = !task.id
  const [form, setForm] = useState({
    title: task.title ?? '',
    description: task.description ?? '',
    assignee: task.assignee ?? '',
    project_id: task.project_id ?? '',
    due_date: task.due_date ?? '',
    priority: task.priority ?? 'medium',
    status: task.status ?? 'todo',
  })
  const [saving, setSaving] = useState(false)
  const set = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) => setForm((f) => ({ ...f, [k]: v }))

  async function save(e: FormEvent) {
    e.preventDefault()
    if (!form.title.trim()) return
    setSaving(true)
    const values: Partial<Task> = {
      title: form.title.trim(),
      description: form.description,
      assignee: form.assignee || null,
      project_id: form.project_id || null,
      due_date: form.due_date || null,
      priority: form.priority,
      status: form.status,
    }
    let ok: boolean
    if (isNew) {
      // New tasks go to the bottom of their column.
      const inCol = tasks.rows.filter((t) => t.status === form.status)
      values.position = inCol.reduce((max, t) => Math.max(max, t.position), 0) + 1000
      ok = !!(await tasks.insert(values))
    } else {
      // Moving to a different column via the form → put it at the bottom there.
      if (task.status !== form.status) {
        const inCol = tasks.rows.filter((t) => t.status === form.status)
        values.position = inCol.reduce((max, t) => Math.max(max, t.position), 0) + 1000
      }
      ok = await tasks.update(task.id!, values)
    }
    setSaving(false)
    if (ok) onClose()
  }

  async function del() {
    if (!task.id || !confirm('Delete this task?')) return
    if (await tasks.remove(task.id)) onClose()
  }

  const activeProjects = projects.rows
    .filter((p) => p.status !== 'done' || p.id === form.project_id)
    .sort((a, b) => a.name.localeCompare(b.name))

  return (
    <Modal
      title={isNew ? 'New task' : 'Edit task'}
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
          <button type="submit" form="task-form" className="btn-primary" disabled={saving || !form.title.trim()}>
            {saving ? 'Saving…' : 'Save'}
          </button>
        </>
      }
    >
      <form id="task-form" onSubmit={save} className="space-y-4">
        <div>
          <label className="label" htmlFor="t-title">Title</label>
          <input id="t-title" className="input" autoFocus={isNew} value={form.title} onChange={(e) => set('title', e.target.value)} placeholder="What needs to happen?" />
        </div>
        <div>
          <label className="label" htmlFor="t-desc">Description</label>
          <textarea id="t-desc" rows={3} className="input" value={form.description} onChange={(e) => set('description', e.target.value)} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label" htmlFor="t-assignee">Assignee</label>
            <select id="t-assignee" className="select" value={form.assignee} onChange={(e) => set('assignee', e.target.value)}>
              <option value="">Unassigned</option>
              {members.map((m) => (
                <option key={m.email} value={m.email}>{m.display_name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="t-project">Project</label>
            <select id="t-project" className="select" value={form.project_id} onChange={(e) => set('project_id', e.target.value)}>
              <option value="">No project</option>
              {activeProjects.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="t-due">Due date</label>
            <input id="t-due" type="date" className="input" value={form.due_date} onChange={(e) => set('due_date', e.target.value)} />
          </div>
          <div>
            <label className="label" htmlFor="t-priority">Priority</label>
            <select id="t-priority" className="select" value={form.priority} onChange={(e) => set('priority', e.target.value as Task['priority'])}>
              {PRIORITIES.map((p) => (
                <option key={p.id} value={p.id}>{p.label}</option>
              ))}
            </select>
          </div>
          <div className="col-span-2">
            <span className="label">Status</span>
            <div className="grid grid-cols-3 gap-1 rounded-xl bg-zinc-950 p-1">
              {TASK_COLUMNS.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => set('status', c.id)}
                  className={`rounded-lg py-2 text-sm transition ${form.status === c.id ? 'bg-zinc-800 text-white' : 'text-zinc-400'}`}
                >
                  {c.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </form>
    </Modal>
  )
}
