import { useEffect, useState, type ReactNode } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import { useData } from '../lib/data'
import { pageName, usePresence } from '../lib/presence'
import { useUI } from '../lib/ui'
import { setPref, usePrefs } from '../lib/prefs'
import { chime, setAmbient } from '../lib/sound'
import { finishFocus, mmss, startBreak, startFocus, stopFocus, toggleFocus, useFocus } from '../lib/focus'
import { useToast } from '../lib/toast'
import { formatTime, cityOf, isAwake } from '../lib/time'
import { AGENCY_NAME } from '../config'
import { KeyboardIcon, LogoutIcon, MoreIcon, MuteIcon, SearchIcon, SoundIcon } from './icons'
import { isAgencyProject, NAV, NAV_GROUPS, PHONE_TABS } from './nav'
import PasswordModal from './PasswordModal'
import BatLogo from './BatLogo'
import Avatar from './Avatar'
import Modal from './Modal'

/** Two-digit function number shown before each menu item, e.g. "01". Keys 1–9 and 0 jump there. */
const fn = (i: number) => String(i + 1).padStart(2, '0')

export default function Layout() {
  const { me, signOut } = useAuth()
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const ui = useUI()
  const prefs = usePrefs()
  const { projects, tasks } = useData()
  const [pwOpen, setPwOpen] = useState(false)
  const [moreOpen, setMoreOpen] = useState(false)

  const otherProjects = projects.rows
    .filter((p) => !isAgencyProject(p.name) && p.status !== 'done')
    .sort((a, b) => a.name.localeCompare(b.name))
  const openCount = (id: string) => tasks.rows.filter((t) => t.project_id === id && t.status !== 'done').length

  // Browser tab title, e.g. "Pipeline · The Bat Cave"
  useEffect(() => {
    const page = NAV.find((n) => ('end' in n && n.end ? pathname === n.to : pathname.startsWith(n.to)))
    document.title = page ? `${page.label} · ${AGENCY_NAME}` : AGENCY_NAME
    setMoreOpen(false)
  }, [pathname])

  // Number keys 1–9, 0 jump to the numbered menu items (when not typing).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement
      if (e.metaKey || e.ctrlKey || e.altKey || el.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName)) return
      if (document.querySelector('[role="dialog"]')) return
      if (e.key === 'p' || e.key === 'P') return navigate('/present')
      if (e.key === 'f' || e.key === 'F') return toggleFocus()
      if (!/^[0-9]$/.test(e.key)) return
      const i = e.key === '0' ? 9 : Number(e.key) - 1
      if (NAV[i]) navigate(NAV[i].to)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [navigate])

  // Browsers only allow sound after a tap/click, so start the ambient sound on the first one.
  useEffect(() => {
    if (!prefs.ambient) return
    const start = () => setAmbient(true)
    window.addEventListener('pointerdown', start, { once: true })
    return () => window.removeEventListener('pointerdown', start)
  }, [prefs.ambient])

  const toggleAmbient = () => {
    setPref('ambient', !prefs.ambient)
    setAmbient(!prefs.ambient)
  }

  return (
    <div className="flex min-h-screen flex-col">
      {/* ================= Top command bar ================= */}
      <header
        className="sticky top-0 z-30 flex h-10 shrink-0 items-stretch border-b border-zinc-800 bg-black"
        style={{ paddingTop: 'env(safe-area-inset-top)', height: 'calc(2.5rem + env(safe-area-inset-top))' }}
      >
        <Link to="/" className="flex items-center gap-2 bg-indigo-500 px-3 text-black md:w-56">
          <BatLogo className="h-3.5 w-7" />
          <span className="font-mono text-[12px] font-bold uppercase tracking-[0.18em]">{AGENCY_NAME.replace(/^The /i, '')}</span>
        </Link>

        <button
          onClick={ui.openPalette}
          className="group flex min-w-0 flex-1 items-center gap-2 border-r border-zinc-800 px-3 text-left font-mono text-[12px] text-zinc-500 hover:bg-zinc-950"
        >
          <span className="text-indigo-500">&gt;</span>
          <span className="truncate group-hover:text-zinc-300">Search restaurants, tasks, commands</span>
          <span className="caret -ml-1 text-indigo-500">▌</span>
          <span className="ml-auto hidden shrink-0 bg-indigo-500 px-1.5 py-0.5 text-[10px] font-bold text-black sm:inline">⌘K &lt;GO&gt;</span>
        </button>

        <Link
          to="/present"
          title="Start the client presentation (P)"
          className="flex items-center gap-2 border-r border-zinc-800 px-3 font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-indigo-400 hover:bg-indigo-500 hover:text-black"
        >
          ▶<span className="hidden sm:inline">Present</span>
        </Link>
        <FocusTimer />
        <Clocks />
        <PartnerStatus />

        <div className="hidden items-center md:flex">
          <BarBtn label={prefs.ambient ? 'Ambient sound off' : 'Ambient sound on'} onClick={toggleAmbient} active={prefs.ambient}>
            {prefs.ambient ? <SoundIcon className="h-4 w-4" /> : <MuteIcon className="h-4 w-4" />}
          </BarBtn>
          <BarBtn label="Keyboard shortcuts" onClick={ui.openShortcuts}>
            <KeyboardIcon className="h-4 w-4" />
          </BarBtn>
          <BarBtn label="Sign out" onClick={signOut}>
            <LogoutIcon className="h-4 w-4" />
          </BarBtn>
        </div>
        <button onClick={ui.openPalette} className="flex w-10 items-center justify-center text-zinc-400 md:hidden" aria-label="Search">
          <SearchIcon className="h-4 w-4" />
        </button>
      </header>

      <div className="flex min-h-0 flex-1">
        {/* ================= Function menu (desktop) ================= */}
        <aside className="sticky top-10 hidden h-[calc(100vh-2.5rem)] w-56 shrink-0 flex-col border-r border-zinc-800 bg-black md:flex">
          <nav className="flex-1 overflow-y-auto py-2">
            {NAV_GROUPS.map((g) => (
              <div key={g.id} className="mb-2">
                <div className="flex items-center gap-2 px-3 pb-1 pt-2 font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-zinc-600">
                  {g.label}
                  <span className="h-px flex-1 bg-zinc-900" />
                </div>
                {NAV.filter((n) => n.group === g.id).map((n) => {
                  const i = NAV.findIndex((x) => x.to === n.to)
                  return (
                    <NavLink
                      key={n.to}
                      to={n.to}
                      end={'end' in n}
                      className={({ isActive }) =>
                        `flex h-8 items-center gap-2.5 px-3 text-[13px] transition ${
                          isActive ? 'bg-indigo-500 font-medium text-black' : 'text-zinc-300 hover:bg-zinc-900 hover:text-indigo-300'
                        }`
                      }
                    >
                      {({ isActive }) => (
                        <>
                          <span className={`w-5 font-mono text-[11px] ${isActive ? 'text-black/70' : 'text-indigo-500/80'}`}>{fn(i)}</span>
                          <span className="flex-1 truncate">{n.label}</span>
                        </>
                      )}
                    </NavLink>
                  )
                })}
                {g.id === 'Projects' &&
                  otherProjects.map((p) => (
                    <Link key={p.id} to={`/tasks?project=${p.id}`} className="flex h-8 items-center gap-2.5 px-3 text-[13px] text-zinc-400 transition hover:bg-zinc-900 hover:text-indigo-300">
                      <span className="w-5 font-mono text-[11px] text-zinc-600">›</span>
                      <span className="min-w-0 flex-1 truncate">{p.name}</span>
                      {openCount(p.id) > 0 && <span className="font-mono text-[11px] text-zinc-600">{openCount(p.id)}</span>}
                    </Link>
                  ))}
              </div>
            ))}
          </nav>

          <div className="border-t border-zinc-800 px-3 py-2.5">
            <div className="flex items-center gap-2">
              <Avatar email={me?.email ?? null} />
              <div className="min-w-0 flex-1 leading-tight">
                <div className="truncate text-[13px]">{me?.display_name}</div>
                <button onClick={() => setPwOpen(true)} className="font-mono text-[10px] uppercase tracking-wider text-zinc-600 hover:text-indigo-300">
                  Change password
                </button>
              </div>
            </div>
          </div>
        </aside>

        {/* ================= Page ================= */}
        <main className="min-w-0 flex-1 px-3 pb-24 pt-4 md:px-6 md:pb-10 md:pt-5">
          <div key={pathname} className="page-in mx-auto max-w-[1400px]">
            <Outlet />
          </div>
        </main>
      </div>

      {/* ================= Bottom tabs (phone) ================= */}
      <nav className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 border-t border-zinc-800 bg-black md:hidden" style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}>
        {NAV.filter((n) => PHONE_TABS.includes(n.to)).map((n) => (
          <NavLink
            key={n.to}
            to={n.to}
            end={'end' in n}
            className={({ isActive }) =>
              `flex flex-col items-center gap-1 py-2 font-mono text-[10px] uppercase tracking-wider ${isActive ? 'bg-indigo-500 text-black' : 'text-zinc-500'}`
            }
          >
            <n.Icon className="h-[18px] w-[18px]" />
            {n.short}
          </NavLink>
        ))}
        <button onClick={() => setMoreOpen(true)} className="flex flex-col items-center gap-1 py-2 font-mono text-[10px] uppercase tracking-wider text-zinc-500">
          <MoreIcon className="h-[18px] w-[18px]" />
          More
        </button>
      </nav>

      {moreOpen && (
        <Modal title="Menu" onClose={() => setMoreOpen(false)}>
          {NAV_GROUPS.map((g) => {
            const items = NAV.filter((n) => n.group === g.id && !PHONE_TABS.includes(n.to))
            if (!items.length && !(g.id === 'Projects' && otherProjects.length)) return null
            return (
              <div key={g.id} className="mb-4">
                <div className="label">{g.label}</div>
                <div className="divide-y divide-zinc-900 border border-zinc-800">
                  {items.map((n) => (
                    <NavLink
                      key={n.to}
                      to={n.to}
                      className={({ isActive }) => `flex items-center gap-3 px-3 py-3 text-sm ${isActive ? 'bg-indigo-500 text-black' : 'text-zinc-200'}`}
                    >
                      <span className="w-5 font-mono text-[11px] text-indigo-500">{fn(NAV.findIndex((x) => x.to === n.to))}</span>
                      {n.label}
                    </NavLink>
                  ))}
                  {g.id === 'Projects' &&
                    otherProjects.map((p) => (
                      <Link key={p.id} to={`/tasks?project=${p.id}`} onClick={() => setMoreOpen(false)} className="flex items-center gap-3 px-3 py-3 text-sm text-zinc-300">
                        <span className="w-5 font-mono text-[11px] text-zinc-600">›</span>
                        {p.name}
                      </Link>
                    ))}
                </div>
              </div>
            )
          })}
          <div className="grid grid-cols-2 gap-px border border-zinc-800 bg-zinc-800">
            <button className="bg-black px-3 py-3 text-left text-sm" onClick={toggleAmbient}>
              Ambient sound: <span className="font-mono text-indigo-400">{prefs.ambient ? 'ON' : 'OFF'}</span>
            </button>
            <button className="bg-black px-3 py-3 text-left text-sm" onClick={() => setPref('sound', !prefs.sound)}>
              Chimes: <span className="font-mono text-indigo-400">{prefs.sound ? 'ON' : 'OFF'}</span>
            </button>
            <button className="bg-black px-3 py-3 text-left text-sm" onClick={() => { setMoreOpen(false); setPwOpen(true) }}>
              Change password
            </button>
            <button className="bg-black px-3 py-3 text-left text-sm text-red-300" onClick={signOut}>
              Sign out
            </button>
          </div>
        </Modal>
      )}
      {pwOpen && <PasswordModal onClose={() => setPwOpen(false)} />}
    </div>
  )
}

function BarBtn({ label, onClick, active, children }: { label: string; onClick: () => void; active?: boolean; children: ReactNode }) {
  return (
    <button
      onClick={onClick}
      title={label}
      aria-label={label}
      className={`flex h-full w-10 items-center justify-center border-l border-zinc-800 transition hover:bg-zinc-900 ${active ? 'text-indigo-400' : 'text-zinc-500 hover:text-zinc-200'}`}
    >
      {children}
    </button>
  )
}

/** Live clocks for each team member's city, e.g. "JAKARTA 16:23". */
function Clocks() {
  const { members } = useAuth()
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 20_000)
    return () => clearInterval(t)
  }, [])
  return (
    <div className="hidden items-center gap-4 border-r border-zinc-800 px-3 font-mono text-[12px] lg:flex">
      {members.map((m) => (
        <span key={m.email} className="flex items-center gap-1.5" title={`${m.display_name} · ${isAwake(now, m.timezone) ? 'awake hours' : 'probably sleeping'}`}>
          <span className={`h-1.5 w-1.5 ${isAwake(now, m.timezone) ? 'bg-emerald-400' : 'bg-zinc-700'}`} />
          <span className="uppercase text-zinc-500">{cityOf(m.timezone).slice(0, 3)}</span>
          <span className="text-zinc-100">{formatTime(now, m.timezone)}</span>
        </span>
      ))}
    </div>
  )
}

/** Partner online / away, with a wave button. */
function PartnerStatus() {
  const { me, members } = useAuth()
  const { online, wave } = usePresence()
  const partner = members.find((m) => m.email !== me?.email)
  if (!partner) return null
  const o = online.find((x) => x.email === partner.email)
  return (
    <button
      onClick={() => wave(partner.email)}
      title={`Wave at ${partner.display_name.split(' ')[0]}`}
      className="flex items-center gap-2 border-r border-zinc-800 px-3 font-mono text-[11px] uppercase hover:bg-zinc-900"
    >
      <span className={`h-1.5 w-1.5 ${o ? 'bg-emerald-400' : 'bg-zinc-700'}`} />
      <span className="text-zinc-200">{partner.display_name.split(' ')[0]}</span>
      <span className={`hidden sm:inline ${o ? 'text-emerald-400' : 'text-zinc-600'}`}>{o ? `ONLINE · ${pageName(o.page)}` : 'AWAY'}</span>
    </button>
  )
}

/** 25-minute focus timer in the top bar. Click to start / stop, or press F. */
function FocusTimer() {
  const f = useFocus()
  const toast = useToast()
  useEffect(() => {
    if (f.mode === 'idle' || f.left > 0) return
    const was = finishFocus()
    chime('success')
    toast(was === 'focus' ? '⏱ Focus done. Take a 5-minute break.' : 'Break over. Back to it.')
    document.title = was === 'focus' ? '⏱ Focus done' : 'Break over'
  }, [f.mode, f.left, toast])
  useEffect(() => {
    const base = document.title.replace(/^\[\d\d:\d\d\] /, '')
    document.title = f.mode === 'idle' ? base : `[${mmss(f.left)}] ${base}`
  }, [f.left, f.mode])

  const pct = f.mode === 'idle' ? 0 : 100 - (f.left / (f.minutes * 60_000)) * 100
  return (
    <div className="group relative hidden items-stretch border-r border-zinc-800 sm:flex">
      <button
        onClick={toggleFocus}
        title={f.mode === 'idle' ? 'Start a 25-minute focus session (F)' : 'Stop the timer (F)'}
        className={`relative flex items-center gap-2 px-3 font-mono text-[11px] uppercase tracking-wider ${
          f.mode === 'focus' ? 'text-indigo-300' : f.mode === 'break' ? 'text-emerald-300' : 'text-zinc-500 hover:text-zinc-200'
        }`}
      >
        <span>{f.mode === 'idle' ? '◷' : f.mode === 'focus' ? '●' : '☕'}</span>
        {f.mode === 'idle' ? <span className="hidden xl:inline">Focus</span> : <span className="text-[12px] text-zinc-100">{mmss(f.left)}</span>}
        {f.sessionsToday > 0 && <span className="text-zinc-600">×{f.sessionsToday}</span>}
        {f.mode !== 'idle' && <span className="absolute inset-x-0 bottom-0 h-0.5 bg-zinc-900"><span className={`block h-full ${f.mode === 'focus' ? 'bg-indigo-500' : 'bg-emerald-500'}`} style={{ width: `${pct}%` }} /></span>}
      </button>
      <div className="absolute right-0 top-full z-40 hidden w-44 border border-zinc-700 bg-black group-hover:block">
        {[
          ['Focus 25 min', () => startFocus(25)],
          ['Focus 50 min', () => startFocus(50)],
          ['Break 5 min', () => startBreak(5)],
          ['Stop', stopFocus],
        ].map(([l, fn]) => (
          <button key={l as string} onClick={fn as () => void} className="block w-full px-3 py-2 text-left font-mono text-[11px] uppercase text-zinc-300 hover:bg-indigo-500 hover:text-black">
            {l as string}
          </button>
        ))}
      </div>
    </div>
  )
}
