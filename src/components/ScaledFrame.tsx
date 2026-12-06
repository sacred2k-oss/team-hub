import { useEffect, useRef, useState, type ReactNode } from 'react'

/**
 * Shows a page designed for `width` px inside a smaller box, scaled down to fit
 * (like a thumbnail of a real website). Uses CSS zoom so scrolling still works.
 */
export default function ScaledFrame({ width, height, scroll = false, children }: { width: number; height: number; scroll?: boolean; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null)
  const [scale, setScale] = useState(0.3)
  useEffect(() => {
    const el = box.current
    if (!el) return
    const ro = new ResizeObserver(() => setScale(Math.min(1, el.clientWidth / width)))
    ro.observe(el)
    return () => ro.disconnect()
  }, [width])
  return (
    <div ref={box} className={`relative w-full ${scroll ? 'overflow-y-auto overflow-x-hidden' : 'overflow-hidden'}`} style={{ height }}>
      <div style={{ width, zoom: scale } as React.CSSProperties}>{children}</div>
    </div>
  )
}
