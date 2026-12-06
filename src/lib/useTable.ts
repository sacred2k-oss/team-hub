import { useCallback, useEffect, useRef, useState } from 'react'
import { supabase } from './supabase'
import { useToast } from './toast'

type Row = { id: string }

/**
 * Loads every row of a table and keeps it live: when the other person
 * changes something, Supabase Realtime pushes it here and the list updates.
 *
 * Also gives insert / update / remove helpers that update the screen
 * immediately (before the server answers) so the app feels fast.
 */
export function useTable<T extends Row>(table: string, opts: { optional?: boolean } = {}) {
  const [rows, setRows] = useState<T[]>([])
  const [loading, setLoading] = useState(true)
  // true when the table doesn't exist yet (the upgrade SQL hasn't been run).
  const [missing, setMissing] = useState(false)
  const optional = !!opts.optional
  const toast = useToast()
  const rowsRef = useRef(rows)
  rowsRef.current = rows

  const reload = useCallback(async () => {
    const { data, error } = await supabase.from(table).select('*')
    if (error) {
      const notThere = /does not exist|could not find the table|PGRST205|42P01/i.test(`${error.code} ${error.message}`)
      if (optional && notThere) setMissing(true)
      else toast(`Couldn't load ${table}: ${error.message}`, 'error')
    } else {
      setMissing(false)
      setRows(data as T[])
    }
    setLoading(false)
  }, [table, toast, optional])

  useEffect(() => {
    reload()
    const channel = supabase
      .channel(`live-${table}-${Math.random().toString(36).slice(2)}`)
      .on('postgres_changes', { event: '*', schema: 'public', table }, (payload) => {
        if (payload.eventType === 'DELETE') {
          const id = (payload.old as Row).id
          setRows((r) => r.filter((x) => x.id !== id))
        } else {
          const row = payload.new as T
          setRows((r) => (r.some((x) => x.id === row.id) ? r.map((x) => (x.id === row.id ? row : x)) : [...r, row]))
        }
      })
      .subscribe((status) => {
        // If the connection dropped and came back, reload to catch anything missed.
        if (status === 'SUBSCRIBED') reload()
      })

    // Phones put tabs to sleep; refresh when the app comes back to the front.
    const onVisible = () => document.visibilityState === 'visible' && reload()
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      document.removeEventListener('visibilitychange', onVisible)
      supabase.removeChannel(channel)
    }
  }, [table, reload])

  const insert = useCallback(
    async (values: Partial<T>) => {
      const { data, error } = await supabase.from(table).insert(values as never).select().single()
      if (error) {
        toast(`Couldn't save: ${error.message}`, 'error')
        return null
      }
      const row = data as T
      setRows((r) => (r.some((x) => x.id === row.id) ? r : [...r, row]))
      return row
    },
    [table, toast],
  )

  /** Insert many rows at once (one request). */
  const insertMany = useCallback(
    async (values: Partial<T>[]) => {
      const { data, error } = await supabase.from(table).insert(values as never).select()
      if (error) {
        toast(`Couldn't save: ${error.message}`, 'error')
        return null
      }
      const added = (data ?? []) as T[]
      setRows((r) => [...r, ...added.filter((a) => !r.some((x) => x.id === a.id))])
      return added
    },
    [table, toast],
  )

  const update = useCallback(
    async (id: string, values: Partial<T>) => {
      const before = rowsRef.current.find((x) => x.id === id)
      setRows((r) => r.map((x) => (x.id === id ? { ...x, ...values } : x)))
      const { error } = await supabase.from(table).update(values as never).eq('id', id)
      if (error) {
        toast(`Couldn't save: ${error.message}`, 'error')
        if (before) setRows((r) => r.map((x) => (x.id === id ? before : x)))
        return false
      }
      return true
    },
    [table, toast],
  )

  const remove = useCallback(
    async (id: string) => {
      const before = rowsRef.current
      setRows((r) => r.filter((x) => x.id !== id))
      const { error } = await supabase.from(table).delete().eq('id', id)
      if (error) {
        toast(`Couldn't delete: ${error.message}`, 'error')
        setRows(before)
        return false
      }
      return true
    },
    [table, toast],
  )

  return { rows, loading, missing, insert, insertMany, update, remove, reload }
}
