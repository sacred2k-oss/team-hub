import { useEffect, useRef, useState } from 'react'
import { useData } from '../lib/data'
import type { Restaurant } from '../lib/types'

/**
 * When a restaurant becomes Paying (a new client) and hasn't been onboarded yet,
 * a small card pops up: "ask what they want → make their to-do list".
 */
export default function OnboardPrompt({ onStart }: { onStart: (r: Restaurant) => void }) {
  const { restaurants, tasks } = useData()
  const prev = useRef<Map<string, string> | null>(null)
  const [queue, setQueue] = useState<string[]>([])

  useEffect(() => {
    if (restaurants.loading) return
    const now = new Map(restaurants.rows.map((r) => [r.id, r.stage]))
    if (prev.current) {
      const fresh = restaurants.rows
        .filter((r) => r.stage === 'paying' && prev.current!.get(r.id) !== 'paying')
        .filter((r) => !r.intake && !tasks.rows.some((t) => t.restaurant_id === r.id))
        .map((r) => r.id)
      if (fresh.length) setQueue((q) => [...q, ...fresh.filter((id) => !q.includes(id))])
    }
    prev.current = now
  }, [restaurants.rows, restaurants.loading, tasks.rows])

  const r = restaurants.rows.find((x) => x.id === queue[0])
  if (!r) return null
  const drop = () => setQueue((q) => q.slice(1))

  return (
    <div className="fixed inset-x-3 bottom-24 z-40 mx-auto max-w-md md:bottom-6 md:left-auto md:right-6 md:mx-0">
      <div className="card border-indigo-400/50 bg-zinc-900/95 shadow-[0_20px_60px_-15px_rgba(0,0,0,0.8),0_0_30px_-8px_rgba(238,122,36,0.45)]">
        <div className="flex items-start gap-3">
          <span className="text-2xl">🎉</span>
          <div className="min-w-0 flex-1">
            <p className="font-medium">{r.name} is a client now!</p>
            <p className="mt-0.5 text-sm text-zinc-400">Ask what they want and get a to-do list made for them.</p>
            <div className="mt-3 flex gap-2">
              <button
                className="btn-primary py-2"
                onClick={() => {
                  drop()
                  onStart(r)
                }}
              >
                🚀 Start onboarding
              </button>
              <button className="btn-ghost py-2" onClick={drop}>
                Later
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
