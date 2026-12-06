import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import { pageName, usePresence } from '../lib/presence'
import { useUI } from '../lib/ui'
import { setPref, usePrefs } from '../lib/prefs'
import { setAmbient } from '../lib/sound'
import { AGENCY_NAME } from '../config'
import { KeyboardIcon, LogoutIcon, MoreIcon, MuteIcon, SearchIcon, SoundIcon } from './icons'
import { isAgencyProject, NAV, NAV_GROUPS, PHONE_TABS } from './nav'
import { useData } from '../lib/data'
import PasswordModal from './PasswordModal'
import { BatBadge } from './BatLogo'
import Campfire from './Campfire'
import Avatar from './Avatar'
import Modal from './Modal'

export default function Layout() {
  const { me, signOut } = useAuth()
  const { pathname } = useLocation()
  const ui = useUI()
  const prefs = usePrefs()
  const [pwOpen, setPwOpen] = useState(false)
  const [moreOpen, setMoreOpen] = useState(false)

  // Browser tab title, e.g. "Pipeline · The Bat Cave"
  useEffect(() => {
    const page = NAV.find((n) => ('end' in n && n.end ? pathname === n.to : pathname.startsWith(n.to)))
    document.title = page ? `${page.label} · ${AGENCY_NAME}` : AGENCY_NAME
    setMoreOpen(false)
  }, [pathname])

  // Browsers only allow sound after a tap/click, so start the fire on the first one.
  useEffect(() => {
    if (!prefs.ambient) return
    const start = () => setAmbient(true)
    window.addEventListener('pointerdown', start, { once: true })
    return () => window.removeEventListener('pointerdown', start)
  }, [prefs.ambient])

  const toggleFire = () => {
    setPref('ambient', !prefs.ambient)
    setAmbient(!prefs.ambient)
  }

  const { projects, tasks } = useData()
  const otherProjects = projects.rows
    .filter((p) => !isAgencyProject(p.name) && p.status !== 'done')
    .sort((a, b) => a.name.localeCompare(b.name))
  const openCount = (id: string) => tasks.rows.filter((t) => t.project_id === id && t.status !== 'done').length

  return (
    <div className="min-h-screen md:flex">
      {/* ---------- Sidebar (tablet / desktop) ---------- */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-zinc-800/70 bg-zinc-950/55 p-4 backdrop-blur-md md:flex">
        <div className="mb-5 flex items-center gap-2.5 px-2">
          <BatBadge size="sm" />
          <span className="font-display text-lg font-semibold">{AGENCY_NAME}</span>
        </div>

        <button
          onClick={ui.openPalette}
          className="mb-4 flex items-center gap-2 rounded-xl border border-zinc-800 bg-zinc-900/60 px-3 py-2 text-sm text-zinc-500 transition hover:border-zinc-700 hover:text-zinc-300"
        >
          <SearchIcon className="h-4 w-4" />
          <span className="flex-1 text-left">Search…</span>
          <kbd className="rounded border border-zinc-700 px-1.5 text-[10px]">⌘K</kbd>
        </button>

        <nav className="flex flex-1 flex-col gap-4 overflow-y-auto">
          {NAV_GROUPS.map((g) => (
            <div key={g.id}>
              <div className="mb-1 px-3 text-[10px] font-semibold uppercase tracking-[0.2em] text-zinc-600">{g.label}</div>
              <div className="flex flex-col gap-0.5">
                {g.id === 'Projects' &&
                  otherProjects.map((p) => (
                    <Link
                      key={p.id}
                      to={`/tasks?project=${p.id}`}
                      className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm text-zinc-400 transition hover:bg-zinc-900 hover:text-zinc-200"
                    >
                      <span className="flex h-5 w-5 items-center justify-center text-[13px]">📁</span>
                      <span className="min-w-0 flex-1 truncate">{p.name}</span>
                      {openCount(p.id) > 0 && <span className="text-[11px] text-zinc-600">{openCount(p.id)}</span>}
                    </Link>
                  ))}
                {NAV.filter((n) => n.group === g.id).map(({ to, label, Icon, ...rest }) => (
                  <NavLink
                    key={to}
                    to={to}
                    end={'end' in rest}
                    className={({ isActive }) =>
                      `group flex items-center gap-3 rounded-xl px-3 py-2 text-sm transition ${
                        isActive
                          ? 'bg-gradient-to-r from-indigo-500/20 to-transparent text-white shadow-[inset_2px_0_0_theme(colors.indigo.400)]'
                          : 'text-zinc-400 hover:bg-zinc-900 hover:text-zinc-200'
                      }`
                    }
                  >
                    <Icon />
                    {label}
                  </NavLink>
                ))}
              </div>
            </div>
          ))}
        </nav>

        <CampPanel />

        <div className="mt-3 flex items-center gap-1 border-t border-zinc-800 pt-3">
          <div className="min-w-0 flex-1 px-1">
            <div className="truncate text-sm font-medium">{me?.display_name}</div>
            <button onClick={() => setPwOpen(true)} className="text-xs text-zinc-500 hover:text-zinc-300">
              Change password
            </button>
          </div>
          <IconBtn label={prefs.ambient ? 'Campfire sound off' : 'Campfire sound on'} onClick={toggleFire} active={prefs.ambient}>
            {prefs.ambient ? <SoundIcon className="h-4 w-4" /> : <MuteIcon className="h-4 w-4" />}
          </IconBtn>
          <IconBtn label="Keyboard shortcuts" onClick={ui.openShortcuts}>
            <KeyboardIcon className="h-4 w-4" />
          </IconBtn>
          <IconBtn label="Sign out" onClick={signOut}>
            <LogoutIcon className="h-4 w-4" />
          </IconBtn>
        </div>
      </aside>

      {/* ---------- Top bar (phone) ---------- */}
      <header
        className="sticky top-0 z-20 flex items-center justify-between border-b border-zinc-800 bg-zinc-950/85 px-4 pb-3 backdrop-blur md:hidden"
        style={{ paddingTop: 'max(0.75rem, env(safe-area-inset-top))' }}
      >
        <div className="flex items-center gap-2">
          <BatBadge size="sm" />
          <span className="font-display text-lg font-semibold">{AGENCY_NAME}</span>
        </div>
        <div className="flex items-center gap-1">
          <PartnerDot />
          <button onClick={ui.openPalette} className="btn-ghost px-2 py-1.5" aria-label="Search">
            <SearchIcon />
          </button>
        </div>
      </header>

      <main className="mx-auto w-full min-w-0 max-w-6xl flex-1 px-4 pb-28 pt-5 md:px-8 md:pb-10 md:pt-8">
        <div key={pathname} className="page-in">
          <Outlet />
        </div>
      </main>

      {/* ---------- Bottom tab bar (phone) ---------- */}
      <nav
        className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 border-t border-zinc-800 bg-zinc-950/90 backdrop-blur md:hidden"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      >
        {NAV.filter((n) => PHONE_TABS.includes(n.to)).map(({ to, short, Icon, ...rest }) => (
          <NavLink
            key={to}
            to={to}
            end={'end' in rest}
            className={({ isActive }) => `flex flex-col items-center gap-1 py-2.5 text-[11px] ${isActive ? 'text-indigo-300' : 'text-zinc-500'}`}
          >
            <Icon />
            {short}
          </NavLink>
        ))}
        <button
          onClick={() => setMoreOpen(true)}
          className={`flex flex-col items-center gap-1 py-2.5 text-[11px] ${
            NAV.some((n) => !PHONE_TABS.includes(n.to) && pathname.startsWith(n.to) && n.to !== '/') ? 'text-indigo-300' : 'text-zinc-500'
          }`}
        >
          <MoreIcon />
          More
        </button>
      </nav>

      {moreOpen && (
        <Modal title="The Bat Cave" onClose={() => setMoreOpen(false)}>
          {NAV_GROUPS.map((g) => {
            const items = NAV.filter((n) => n.group === g.id && !PHONE_TABS.includes(n.to))
            if (!items.length && !(g.id === 'Projects' && otherProjects.length)) return null
            return (
              <div key={g.id} className="mb-4">
                <div className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-zinc-500">{g.label}</div>
                <div className="grid grid-cols-3 gap-2">
                  {items.map(({ to, short, Icon }) => (
                    <NavLink
                      key={to}
                      to={to}
                      className={({ isActive }) =>
                        `flex flex-col items-center gap-1.5 rounded-2xl border px-2 py-4 text-xs ${
                          isActive ? 'border-indigo-400/60 bg-indigo-500/15 text-white' : 'border-zinc-800 bg-zinc-900/60 text-zinc-300'
                        }`
                      }
                    >
                      <Icon />
                      {short}
                    </NavLink>
                  ))}
                  {g.id === 'Projects' &&
                    otherProjects.map((p) => (
                      <Link key={p.id} to={`/tasks?project=${p.id}`} onClick={() => setMoreOpen(false)} className="flex flex-col items-center gap-1.5 rounded-2xl border border-zinc-800 bg-zinc-900/60 px-2 py-4 text-center text-xs text-zinc-300">
                        <span className="text-lg leading-5">📁</span>
                        <span className="line-clamp-1">{p.name}</span>
                      </Link>
                    ))}
                </div>
              </div>
            )
          })}
          <div className="mt-4"><CampPanel /></div>
          <div className="mt-4 grid grid-cols-2 gap-2">
            <button className="btn-ghost border border-zinc-800" onClick={toggleFire}>
              {prefs.ambient ? '🔥 Fire sound: on' : '🪵 Fire sound: off'}
            </button>
            <button className="btn-ghost border border-zinc-800" onClick={() => setPref('sound', !prefs.sound)}>
              {prefs.sound ? '🔔 Chimes: on' : '🔕 Chimes: off'}
            </button>
            <button className="btn-ghost border border-zinc-800" onClick={() => { setMoreOpen(false); setPwOpen(true) }}>
              Change password
            </button>
            <button className="btn-ghost border border-zinc-800" onClick={signOut}>
              <LogoutIcon className="h-4 w-4" /> Sign out
            </button>
          </div>
        </Modal>
      )}
      {pwOpen && <PasswordModal onClose={() => setPwOpen(false)} />}
    </div>
  )
}

function IconBtn({ label, onClick, active, children }: { label: string; onClick: () => void; active?: boolean; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      title={label}
      aria-label={label}
      className={`rounded-lg p-2 transition hover:bg-zinc-800 ${active ? 'text-indigo-300' : 'text-zinc-500 hover:text-zinc-200'}`}
    >
      {children}
    </button>
  )
}

/** Campfire + who else is in the cave right now, with a wave button. */
function CampPanel() {
  const { me, members } = useAuth()
  const { online, wave } = usePresence()
  const others = members.filter((m) => m.email !== me?.email)
  return (
    <div className="rounded-2xl border border-zinc-800/80 bg-zinc-900/50 p-3">
      <div className="flex items-center gap-3">
        <Campfire className="h-11 w-12 shrink-0" />
        <div className="min-w-0 flex-1 space-y-1.5">
          {others.map((m) => {
            const o = online.find((x) => x.email === m.email)
            return (
              <div key={m.email} className="flex items-center gap-2">
                <span className="relative">
                  <Avatar email={m.email} />
                  <span className={`absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-zinc-900 ${o ? 'bg-emerald-400' : 'bg-zinc-600'}`} />
                </span>
                <div className="min-w-0 flex-1 leading-tight">
                  <div className="truncate text-sm">{m.display_name.split(' ')[0]}</div>
                  <div className="truncate text-[11px] text-zinc-500">{o ? `online · ${pageName(o.page)}` : "away from camp"}</div>
                </div>
                <button
                  onClick={() => wave(m.email)}
                  title={`Wave at ${m.display_name.split(' ')[0]}`}
                  className="rounded-lg px-1.5 py-1 text-base transition hover:scale-110 hover:bg-zinc-800 active:scale-95"
                >
                  👋
                </button>
              </div>
            )
          })}
          {!others.length && <p className="text-xs text-zinc-500">Just you at the fire.</p>}
        </div>
      </div>
    </div>
  )
}

/** Tiny "partner is online" dot for the phone header. */
function PartnerDot() {
  const { me, members } = useAuth()
  const { isOnline } = usePresence()
  const partner = members.find((m) => m.email !== me?.email)
  if (!partner) return null
  const on = isOnline(partner.email)
  return (
    <span className="mr-1 flex items-center gap-1.5 rounded-full border border-zinc-800 bg-zinc-900/70 py-1 pl-1 pr-2 text-[11px] text-zinc-400" title={on ? 'Online' : 'Away'}>
      <span className="relative">
        <Avatar email={partner.email} size="sm" />
        <span className={`absolute -bottom-0.5 -right-0.5 h-2 w-2 rounded-full border border-zinc-900 ${on ? 'bg-emerald-400' : 'bg-zinc-600'}`} />
      </span>
      {on ? 'online' : 'away'}
    </span>
  )
}
