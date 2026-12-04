/** Tiny confetti burst in campfire colors. No library needed. */
const COLORS = ['#ee7a24', '#f9953f', '#fde7a6', '#fcd34d', '#34d399', '#fff8e7']

export function confetti(pieces = 140) {
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
  const canvas = document.createElement('canvas')
  canvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:9999'
  document.body.appendChild(canvas)
  const dpr = window.devicePixelRatio || 1
  const W = (canvas.width = window.innerWidth * dpr)
  const H = (canvas.height = window.innerHeight * dpr)
  const g = canvas.getContext('2d')!
  const parts = Array.from({ length: pieces }, () => ({
    x: W / 2 + (Math.random() - 0.5) * W * 0.3,
    y: H * 0.65,
    vx: (Math.random() - 0.5) * 22 * dpr,
    vy: -(12 + Math.random() * 18) * dpr,
    r: Math.random() * Math.PI,
    vr: (Math.random() - 0.5) * 0.4,
    w: (5 + Math.random() * 6) * dpr,
    h: (8 + Math.random() * 8) * dpr,
    c: COLORS[Math.floor(Math.random() * COLORS.length)],
  }))
  const start = performance.now()
  function frame(now: number) {
    const t = now - start
    g.clearRect(0, 0, W, H)
    for (const p of parts) {
      p.vy += 0.55 * dpr
      p.vx *= 0.985
      p.x += p.vx
      p.y += p.vy
      p.r += p.vr
      g.save()
      g.globalAlpha = Math.max(0, 1 - t / 3200)
      g.translate(p.x, p.y)
      g.rotate(p.r)
      g.fillStyle = p.c
      g.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * Math.abs(Math.cos(p.r * 2)))
      g.restore()
    }
    if (t < 3300) requestAnimationFrame(frame)
    else canvas.remove()
  }
  requestAnimationFrame(frame)
}
