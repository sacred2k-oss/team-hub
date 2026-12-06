import { useEffect, type CSSProperties, type ReactNode } from 'react'
import { loadFonts, type SiteStyle } from '../lib/siteStyles'

export type DemoContent = {
  name?: string
  city?: string
  cuisine?: string
  tagline?: string
  story?: string
  headingFont?: string
  bodyFont?: string
  colors?: SiteStyle['colors']
}

const EMOJI: Record<string, string[]> = {
  fine: ['🍷', '🥩', '🦪', '🍮'],
  trattoria: ['🍝', '🍕', '🍷', '🍋'],
  modern: ['🥗', '🥑', '🍣', '🥤'],
  street: ['🍔', '🍟', '🌶️', '🥤'],
  zen: ['🍜', '🥟', '🍣', '🍵'],
  cafe: ['☕', '🥞', '🥐', '🍰'],
  gasthaus: ['🍺', '🥨', '🍖', '🥧'],
}

/**
 * A full example restaurant website in the chosen style.
 * Used for the gallery and to show customers what their site could look like.
 * `narrow` = phone layout (the preview frame decides, not the real screen).
 */
export default function DemoSite({ style, content = {}, narrow = false }: { style: SiteStyle; content?: DemoContent; narrow?: boolean }) {
  const c = content.colors ?? style.colors
  const hf = content.headingFont ?? style.fonts.heading
  const bf = content.bodyFont ?? style.fonts.body
  useEffect(() => {
    loadFonts([hf, bf, style.fonts.accent])
  }, [hf, bf, style.fonts.accent])

  const name = content.name?.trim() || style.sample.name
  const city = content.city?.trim() || 'Berlin'
  const tagline = content.tagline?.trim() || style.sample.tagline
  const story = content.story?.trim() || style.sample.story
  const cuisine = content.cuisine?.trim() || style.sample.cuisine
  const emoji = EMOJI[style.id] ?? ['🍽️', '🥘', '🍷', '🍰']
  const poster = style.layout === 'poster'
  const upper = poster ? 'uppercase' : 'none'
  const pad = narrow ? '22px' : '64px'

  const H = (size: number, extra: CSSProperties = {}): CSSProperties => ({
    fontFamily: `'${hf}', serif`,
    fontSize: narrow ? Math.round(size * 0.62) : size,
    lineHeight: poster ? 0.92 : 1.08,
    fontWeight: poster ? 400 : 600,
    textTransform: upper,
    letterSpacing: poster ? '0.01em' : style.id === 'fine' ? '0.02em' : '-0.01em',
    margin: 0,
    ...extra,
  })
  const btn = (primary: boolean): CSSProperties => ({
    display: 'inline-block',
    padding: narrow ? '12px 18px' : '15px 26px',
    borderRadius: style.radius,
    background: primary ? c.primary : 'transparent',
    color: primary ? (isLight(c.primary) ? '#111' : '#fff') : c.text,
    border: `${poster ? 3 : 1}px solid ${primary ? c.primary : c.text}`,
    fontWeight: 600,
    fontSize: narrow ? 13 : 15,
    letterSpacing: style.id === 'fine' ? '0.18em' : poster ? '0.05em' : 0,
    textTransform: style.id === 'fine' || poster ? 'uppercase' : 'none',
    fontFamily: poster ? `'${hf}'` : undefined,
  })

  const Photo = ({ e, h, label, tilt = 0 }: { e: string; h: number; label?: string; tilt?: number }) => (
    <div
      style={{
        position: 'relative',
        height: narrow ? h * 0.65 : h,
        borderRadius: style.radius,
        overflow: 'hidden',
        transform: tilt ? `rotate(${tilt}deg)` : undefined,
        border: poster ? `4px solid ${c.text}` : undefined,
        background: `radial-gradient(circle at 30% 30%, ${hexA(c.primary, 0.55)}, transparent 60%), radial-gradient(circle at 75% 70%, ${hexA(c.accent, 0.5)}, transparent 55%), ${c.surface}`,
      }}
    >
      <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', fontSize: narrow ? h * 0.25 : h * 0.32, filter: 'drop-shadow(0 12px 18px rgba(0,0,0,.35))' }}>{e}</div>
      {label && (
        <span style={{ position: 'absolute', left: 10, bottom: 8, fontSize: 10, opacity: 0.6, color: c.text, fontFamily: `'${bf}'` }}>{label}</span>
      )}
    </div>
  )

  const Section = ({ children, bg, id }: { children: ReactNode; bg?: string; id?: string }) => (
    <section id={id} style={{ padding: `${narrow ? 44 : 96}px ${pad}`, background: bg }}>
      {children}
    </section>
  )
  const Kicker = ({ children }: { children: ReactNode }) => (
    <div
      style={{
        fontFamily: style.fonts.accent ? `'${style.fonts.accent}', cursive` : `'${bf}'`,
        fontSize: style.fonts.accent ? (narrow ? 20 : 26) : 12,
        letterSpacing: style.fonts.accent ? 0 : '0.25em',
        textTransform: style.fonts.accent ? 'none' : 'uppercase',
        color: c.primary,
        marginBottom: 12,
      }}
    >
      {children}
    </div>
  )

  return (
    <div style={{ background: c.bg, color: c.text, fontFamily: `'${bf}', system-ui, sans-serif`, fontSize: narrow ? 14 : 16, lineHeight: 1.6 }}>
      {/* Nav */}
      <nav style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: `18px ${pad}`, borderBottom: `1px solid ${hexA(c.text, 0.1)}` }}>
        <div style={{ ...H(26, { lineHeight: 1 }), fontSize: narrow ? 18 : 24 }}>{name}</div>
        {narrow ? (
          <div style={{ fontSize: 22 }}>☰</div>
        ) : (
          <div style={{ display: 'flex', gap: 28, alignItems: 'center', fontSize: 14, color: c.muted }}>
            <span>Menu</span>
            <span>Story</span>
            <span>Visit</span>
            <span style={{ ...btn(true), padding: '9px 16px', fontSize: 13 }}>Book a table</span>
          </div>
        )}
      </nav>

      {/* Hero */}
      {style.layout === 'center' && (
        <section style={{ position: 'relative', padding: `${narrow ? 60 : 130}px ${pad}`, textAlign: 'center', background: `radial-gradient(ellipse at 50% 120%, ${hexA(c.primary, 0.28)}, transparent 60%)` }}>
          <Kicker>{cuisine} · {city}</Kicker>
          <h1 style={H(84)}>{name}</h1>
          <p style={{ margin: '22px auto 34px', maxWidth: 520, color: c.muted, fontSize: narrow ? 15 : 19 }}>{tagline}</p>
          <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
            <span style={btn(true)}>Book a table</span>
            <span style={btn(false)}>See the menu</span>
          </div>
          <div style={{ marginTop: narrow ? 36 : 60 }}>
            <Photo e={emoji[0]} h={360} label="hero photo" />
          </div>
        </section>
      )}
      {style.layout === 'split' && (
        <section style={{ display: 'grid', gridTemplateColumns: narrow ? '1fr' : '1.05fr 1fr', gap: narrow ? 28 : 56, alignItems: 'center', padding: `${narrow ? 40 : 90}px ${pad}` }}>
          <div>
            <Kicker>{style.fonts.accent ? `Benvenuti in ${city}!` : `${cuisine} · ${city}`}</Kicker>
            <h1 style={H(76)}>{tagline}</h1>
            <p style={{ margin: '20px 0 30px', color: c.muted, fontSize: narrow ? 15 : 18, maxWidth: 480 }}>{story}</p>
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
              <span style={btn(true)}>Book a table</span>
              <span style={btn(false)}>Our menu</span>
            </div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1.3fr 1fr', gap: 14 }}>
            <div style={{ gridRow: 'span 2' }}>
              <Photo e={emoji[0]} h={420} label="signature dish" />
            </div>
            <Photo e={emoji[1]} h={203} />
            <Photo e={emoji[2]} h={203} />
          </div>
        </section>
      )}
      {style.layout === 'poster' && (
        <section style={{ padding: `${narrow ? 36 : 70}px ${pad}`, overflow: 'hidden' }}>
          <div style={{ display: 'grid', gridTemplateColumns: narrow ? '1fr' : '1.4fr 1fr', gap: 30, alignItems: 'center' }}>
            <div>
              <span style={{ display: 'inline-block', background: c.accent, color: '#fff', padding: '6px 12px', transform: 'rotate(-3deg)', fontWeight: 700, fontSize: 13, marginBottom: 16 }}>
                NEW IN {city.toUpperCase()}
              </span>
              <h1 style={{ ...H(150), color: c.primary }}>{tagline}</h1>
              <div style={{ display: 'flex', gap: 12, marginTop: 26, flexWrap: 'wrap' }}>
                <span style={btn(true)}>Order now</span>
                <span style={btn(false)}>Menu</span>
              </div>
            </div>
            <Photo e={emoji[0]} h={380} tilt={3} />
          </div>
          <div style={{ marginTop: 40, background: c.primary, color: '#111', padding: '12px 0', whiteSpace: 'nowrap', overflow: 'hidden', fontFamily: `'${hf}'`, fontSize: narrow ? 22 : 34 }}>
            {Array.from({ length: 6 }, () => `${name} ★ `).join('')}
          </div>
        </section>
      )}

      {/* Story (center & poster layouts; split already shows it) */}
      {style.layout !== 'split' && (
        <Section bg={c.surface}>
          <div style={{ display: 'grid', gridTemplateColumns: narrow ? '1fr' : '1fr 1fr', gap: narrow ? 24 : 60, alignItems: 'center' }}>
            <Photo e={emoji[3]} h={320} label="interior / team" />
            <div>
              <Kicker>Our story</Kicker>
              <h2 style={H(48)}>{style.id === 'gasthaus' ? 'Tradition, frisch gekocht.' : poster ? 'No shortcuts.' : 'Made with care.'}</h2>
              <p style={{ color: c.muted, marginTop: 16, fontSize: narrow ? 15 : 17 }}>{story}</p>
            </div>
          </div>
        </Section>
      )}

      {/* Menu */}
      <Section id="menu">
        <div style={{ textAlign: style.layout === 'center' ? 'center' : 'left', marginBottom: narrow ? 24 : 44 }}>
          <Kicker>Menu</Kicker>
          <h2 style={H(56)}>{poster ? 'The menu' : 'From our kitchen'}</h2>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: narrow ? '1fr' : 'repeat(3, 1fr)', gap: narrow ? 16 : 26 }}>
          {style.sample.dishes.map((d, i) => (
            <div key={d.name} style={{ background: c.surface, borderRadius: style.radius, padding: narrow ? 16 : 22, border: poster ? `3px solid ${c.text}` : `1px solid ${hexA(c.text, 0.08)}` }}>
              <Photo e={emoji[i % emoji.length]} h={170} />
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, marginTop: 16, alignItems: 'baseline' }}>
                <h3 style={{ ...H(26), fontSize: narrow ? 18 : 22 }}>{d.name}</h3>
                <span style={{ color: c.primary, fontWeight: 700, whiteSpace: 'nowrap' }}>{d.price} €</span>
              </div>
              <p style={{ color: c.muted, margin: '6px 0 0', fontSize: 14 }}>{d.desc}</p>
            </div>
          ))}
        </div>
      </Section>

      {/* Reviews */}
      <Section bg={c.surface}>
        <div style={{ textAlign: 'center', marginBottom: 30 }}>
          <div style={{ color: c.primary, fontSize: narrow ? 20 : 26, letterSpacing: 4 }}>★★★★★</div>
          <div style={{ color: c.muted, fontSize: 14 }}>4.8 on Google · 312 reviews</div>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: narrow ? '1fr' : 'repeat(3, 1fr)', gap: 18 }}>
          {['Best dinner we had in months. We will be back!', 'Super friendly team and the food was amazing.', 'Cozy place, fair prices, perfect for date night.'].map((q, i) => (
            <figure key={i} style={{ margin: 0, padding: 22, background: c.bg, borderRadius: style.radius, border: `1px solid ${hexA(c.text, 0.08)}` }}>
              <blockquote style={{ margin: 0, fontFamily: `'${hf}'`, fontSize: narrow ? 17 : 20, lineHeight: 1.35, textTransform: upper }}>“{q}”</blockquote>
              <figcaption style={{ marginTop: 12, fontSize: 13, color: c.muted }}>— {['Julia M.', 'Thomas K.', 'Aylin S.'][i]}</figcaption>
            </figure>
          ))}
        </div>
      </Section>

      {/* Booking band */}
      <section style={{ padding: `${narrow ? 44 : 80}px ${pad}`, background: c.primary, color: isLight(c.primary) ? '#111' : '#fff', textAlign: 'center' }}>
        <h2 style={{ ...H(60), color: 'inherit' }}>{poster ? 'Hungry? Come by.' : 'Reserve your table'}</h2>
        <p style={{ opacity: 0.8, margin: '12px 0 24px' }}>Online in 30 seconds, or call us.</p>
        <span style={{ ...btn(false), border: `${poster ? 3 : 1}px solid currentColor`, color: 'inherit' }}>Book now</span>
      </section>

      {/* Hours & location */}
      <Section>
        <div style={{ display: 'grid', gridTemplateColumns: narrow ? '1fr' : '1fr 1fr', gap: narrow ? 24 : 56 }}>
          <div>
            <Kicker>Visit us</Kicker>
            <h2 style={H(44)}>Opening hours</h2>
            <table style={{ marginTop: 18, width: '100%', borderCollapse: 'collapse', fontSize: 15 }}>
              <tbody>
                {[['Monday', 'Closed'], ['Tue – Fri', '12:00 – 22:00'], ['Saturday', '12:00 – 23:00'], ['Sunday', '12:00 – 21:00']].map(([d, h]) => (
                  <tr key={d} style={{ borderBottom: `1px solid ${hexA(c.text, 0.1)}` }}>
                    <td style={{ padding: '10px 0' }}>{d}</td>
                    <td style={{ padding: '10px 0', textAlign: 'right', color: h === 'Closed' ? c.muted : c.text }}>{h}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div style={{ borderRadius: style.radius, minHeight: 220, background: `repeating-linear-gradient(45deg, ${c.surface}, ${c.surface} 14px, ${hexA(c.text, 0.04)} 14px, ${hexA(c.text, 0.04)} 28px)`, display: 'grid', placeItems: 'center', textAlign: 'center', padding: 20 }}>
            <div>
              <div style={{ fontSize: 34 }}>📍</div>
              <div style={{ fontWeight: 600 }}>Hauptstraße 12, {city}</div>
              <div style={{ ...btn(false), marginTop: 12, padding: '8px 14px', fontSize: 13 }}>Get directions</div>
            </div>
          </div>
        </div>
      </Section>

      {/* Footer */}
      <footer style={{ padding: `32px ${pad}`, borderTop: `1px solid ${hexA(c.text, 0.1)}`, display: 'flex', flexWrap: 'wrap', gap: 16, justifyContent: 'space-between', fontSize: 13, color: c.muted }}>
        <span>© {new Date().getFullYear()} {name}</span>
        <span>Impressum · Datenschutz · Instagram</span>
      </footer>

      {narrow && (
        <div style={{ position: 'sticky', bottom: 0, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, padding: 10, background: hexA(c.bg, 0.95), borderTop: `1px solid ${hexA(c.text, 0.1)}` }}>
          <span style={{ ...btn(false), textAlign: 'center' }}>📞 Call</span>
          <span style={{ ...btn(true), textAlign: 'center' }}>Book</span>
        </div>
      )}
    </div>
  )
}

function hexA(hex: string, a: number) {
  const h = hex.replace('#', '')
  const n = parseInt(h.length === 3 ? h.split('').map((x) => x + x).join('') : h, 16)
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`
}
function isLight(hex: string) {
  const h = hex.replace('#', '')
  const n = parseInt(h.length === 3 ? h.split('').map((x) => x + x).join('') : h, 16)
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255]
  return (r * 299 + g * 587 + b * 114) / 1000 > 150
}
