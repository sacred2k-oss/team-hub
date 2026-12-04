import { memo } from 'react'

/** Same "random" numbers on every load, so the sky doesn't jump around. */
function seeded(seed: number) {
  let s = seed
  return () => {
    s = (s * 16807) % 2147483647
    return (s - 1) / 2147483646
  }
}

const rand = seeded(42)
const STARS = Array.from({ length: 130 }, () => {
  const y = Math.pow(rand(), 1.6) * 430 // more stars near the top
  return { x: rand() * 1000, y, r: 0.35 + rand() * 1.05, twinkle: rand() < 0.35, delay: rand() * 4 }
})

function pine(x: number, base: number, h: number, w: number) {
  const p = (dx: number, dy: number) => `${(x + dx * w).toFixed(1)} ${(base - dy * h).toFixed(1)}`
  return `M${p(0, 1)}L${p(-0.3, 0.62)}L${p(-0.17, 0.62)}L${p(-0.42, 0.3)}L${p(-0.25, 0.3)}L${p(-0.5, 0)}L${p(0.5, 0)}L${p(0.25, 0.3)}L${p(0.42, 0.3)}L${p(0.17, 0.62)}L${p(0.3, 0.62)}Z`
}

function treeline(seed: number, minH: number, maxH: number, gap: number) {
  const r = seeded(seed)
  let d = ''
  for (let x = -20; x < 1240; x += gap * (0.6 + r() * 0.8)) {
    const h = minH + r() * (maxH - minH)
    d += pine(x, 200, h, h * (0.42 + r() * 0.12))
  }
  return d
}
const BACK_TREES = treeline(7, 60, 135, 34)
const FRONT_TREES = treeline(99, 40, 105, 46)

/** Fixed background: stars, moon, pine forest and the glow of a campfire. */
function NightScene() {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      {/* Stars */}
      <svg className="absolute inset-0 h-full w-full" viewBox="0 0 1000 600" preserveAspectRatio="xMidYMin slice">
        {STARS.map((s, i) => (
          <circle
            key={i}
            cx={s.x}
            cy={s.y}
            r={s.r}
            fill="#fff8e7"
            className={s.twinkle ? 'twinkle' : undefined}
            style={s.twinkle ? { animationDelay: `${s.delay}s` } : { opacity: 0.35 + s.r * 0.35 }}
          />
        ))}
      </svg>

      {/* Moon */}
      <div
        className="absolute -right-4 top-[27%] h-12 w-12 rounded-full md:right-[1.5%] md:top-[3%] md:h-12 md:w-12"
        style={{
          background: 'radial-gradient(circle at 35% 35%, #fbf6ea 0%, #efe4cc 55%, #d9caa9 100%)',
          boxShadow: '0 0 60px 18px rgba(240, 228, 200, 0.12), 0 0 140px 60px rgba(150, 170, 220, 0.06)',
        }}
      >
        <span className="absolute left-[55%] top-[30%] h-[18%] w-[18%] rounded-full bg-[#d6c7a6]/60" />
        <span className="absolute left-[28%] top-[58%] h-[12%] w-[12%] rounded-full bg-[#d6c7a6]/50" />
      </div>

      {/* Campfire glow rising from the ground */}
      <div
        className="fire-glow absolute -bottom-[260px] left-1/2 h-[560px] w-[1100px] max-w-[220vw] rounded-full"
        style={{
          transform: 'translateX(-50%)',
          background: 'radial-gradient(closest-side, rgba(238,122,36,0.28), rgba(238,122,36,0.10) 45%, transparent 75%)',
        }}
      />

      {/* Pine forest */}
      <svg
        className="absolute inset-x-0 bottom-0 h-[24vh] max-h-[220px] min-h-[120px] w-full"
        viewBox="0 0 1200 200"
        preserveAspectRatio="xMidYMax slice"
      >
        <path d={BACK_TREES} fill="#0e1424" />
        <path d={FRONT_TREES} fill="#07090e" />
        <rect x="0" y="194" width="1200" height="6" fill="#07090e" />
      </svg>
    </div>
  )
}

export default memo(NightScene)
