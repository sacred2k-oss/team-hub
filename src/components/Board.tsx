import { useMemo, useState, type ReactNode } from 'react'
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  closestCorners,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
} from '@dnd-kit/core'
import { SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { PlusIcon } from './icons'

type Item = { id: string; position: number }
type Columns = Record<string, string[]>

export type BoardColumn = { id: string; label: string; dot?: string; extra?: ReactNode }

/**
 * A drag-and-drop Kanban board, used by Tasks and Pipeline.
 * - Desktop: drag with the mouse.
 * - Phone: press and hold a card ~0.2s, then drag. Normal swipes still scroll.
 */
export default function Board<T extends Item>({
  columns,
  items,
  getColumn,
  renderCard,
  onMove,
  onOpen,
  onAdd,
  layout = 'grid',
}: {
  columns: BoardColumn[]
  items: T[]
  getColumn: (item: T) => string
  renderCard: (item: T, dragging?: boolean) => ReactNode
  onMove: (id: string, column: string, position: number) => void
  onOpen: (item: T) => void
  onAdd?: (column: string) => void
  /** 'grid' = equal columns on desktop (3 columns). 'scroll' = fixed-width columns that scroll sideways (5+ columns). */
  layout?: 'grid' | 'scroll'
}) {
  const byId = useMemo(() => new Map(items.map((t) => [t.id, t])), [items])

  const baseColumns = useMemo<Columns>(() => {
    const cols: Columns = Object.fromEntries(columns.map((c) => [c.id, [] as string[]]))
    for (const t of [...items].sort((a, b) => a.position - b.position)) cols[getColumn(t)]?.push(t.id)
    return cols
  }, [items, columns, getColumn])

  // While dragging we keep our own copy of the columns so cards can move freely.
  const [dragColumns, setDragColumns] = useState<Columns | null>(null)
  const [activeId, setActiveId] = useState<string | null>(null)
  const cols = dragColumns ?? baseColumns

  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  const findColumn = (id: string, c: Columns): string | null => {
    if (id in c) return id
    return Object.keys(c).find((k) => c[k].includes(id)) ?? null
  }

  function onDragStart(e: DragStartEvent) {
    setActiveId(String(e.active.id))
    setDragColumns(baseColumns)
  }

  function onDragOver({ active, over }: DragOverEvent) {
    if (!over) return
    setDragColumns((c) => {
      if (!c) return c
      const id = String(active.id)
      const from = findColumn(id, c)
      const to = findColumn(String(over.id), c)
      if (!from || !to || from === to) return c
      const overIdx = c[to].indexOf(String(over.id))
      const at = overIdx >= 0 ? overIdx : c[to].length
      return { ...c, [from]: c[from].filter((x) => x !== id), [to]: [...c[to].slice(0, at), id, ...c[to].slice(at)] }
    })
  }

  function onDragEnd({ active, over }: DragEndEvent) {
    const c = dragColumns
    setActiveId(null)
    setDragColumns(null)
    if (!c || !over) return
    const id = String(active.id)
    const col = findColumn(id, c)
    if (!col || col !== findColumn(String(over.id), c)) return

    let list = c[col]
    const oldIdx = list.indexOf(id)
    const newIdx = list.indexOf(String(over.id))
    if (newIdx >= 0 && oldIdx !== newIdx) list = arrayMove(list, oldIdx, newIdx)

    // New position = halfway between the neighbours above and below.
    const idx = list.indexOf(id)
    const prev = idx > 0 ? byId.get(list[idx - 1])?.position : undefined
    const next = idx < list.length - 1 ? byId.get(list[idx + 1])?.position : undefined
    let position: number
    if (prev === undefined && next === undefined) position = 1000
    else if (prev === undefined) position = next! - 1000
    else if (next === undefined) position = prev + 1000
    else position = (prev + next) / 2

    const item = byId.get(id)
    if (!item || (getColumn(item) === col && item.position === position)) return
    onMove(id, col, position)
  }

  const active = activeId ? byId.get(activeId) : null
  const wrap =
    layout === 'grid'
      ? '-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-4 md:mx-0 md:grid md:grid-cols-3 md:overflow-visible md:px-0'
      : '-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-4 md:mx-0 md:snap-none md:px-0'
  const colWidth = layout === 'grid' ? 'w-[82vw] max-w-sm md:w-auto md:max-w-none' : 'w-[82vw] max-w-xs md:w-64'

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDragEnd={onDragEnd}
      onDragCancel={() => {
        setActiveId(null)
        setDragColumns(null)
      }}
    >
      <div className={wrap}>
        {columns.map((c) => (
          <Column key={c.id} column={c} ids={cols[c.id] ?? []} className={colWidth} onAdd={onAdd && (() => onAdd(c.id))}>
            {(cols[c.id] ?? []).map((id) => {
              const item = byId.get(id)
              return item ? (
                <SortableItem key={id} id={id} onOpen={() => onOpen(item)}>
                  {renderCard(item)}
                </SortableItem>
              ) : null
            })}
          </Column>
        ))}
      </div>
      <DragOverlay>{active ? <div className="rotate-2">{renderCard(active, true)}</div> : null}</DragOverlay>
    </DndContext>
  )
}

function Column({
  column,
  ids,
  className,
  onAdd,
  children,
}: {
  column: BoardColumn
  ids: string[]
  className: string
  onAdd?: () => void
  children: ReactNode
}) {
  const { setNodeRef, isOver } = useDroppable({ id: column.id })
  return (
    <section className={`flex shrink-0 snap-center flex-col rounded-2xl border border-zinc-800 bg-zinc-900/40 ${className}`}>
      <header className="flex items-center justify-between gap-2 px-3 pb-2 pt-3">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-zinc-300">
          {column.dot && <span className={`h-2 w-2 rounded-full ${column.dot}`} />}
          {column.label} <span className="text-zinc-500">{ids.length}</span>
        </h2>
        <div className="flex items-center gap-1">
          {column.extra}
          {onAdd && (
            <button className="btn-ghost p-1" onClick={onAdd} aria-label={`Add to ${column.label}`}>
              <PlusIcon className="h-4 w-4" />
            </button>
          )}
        </div>
      </header>
      <SortableContext id={column.id} items={ids} strategy={verticalListSortingStrategy}>
        <div ref={setNodeRef} className={`flex min-h-[120px] flex-1 flex-col gap-2 rounded-b-2xl px-2 pb-2 transition ${isOver ? 'bg-zinc-800/30' : ''}`}>
          {children}
          {ids.length === 0 && <p className="px-2 py-6 text-center text-xs text-zinc-600">Nothing here</p>}
        </div>
      </SortableContext>
    </section>
  )
}

function SortableItem({ id, onOpen, children }: { id: string; onOpen: () => void; children: ReactNode }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id })
  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition, touchAction: 'manipulation' }}
      className={isDragging ? 'opacity-30' : ''}
      {...attributes}
      {...listeners}
      onClick={onOpen}
    >
      {children}
    </div>
  )
}
