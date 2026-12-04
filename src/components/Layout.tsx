import { useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import { AGENCY_NAME } from '../config'
import { FolderIcon, HomeIcon, LogoutIcon, NoteIcon, StoreIcon, TasksIcon } from './icons'
import PasswordModal from './PasswordModal'
import { BatBadge } from './BatLogo'
import Campfire from './Campfire'

const NAV = [
  { to: '/', label: 'Base', short: 'Base', Icon: HomeIcon, end: true },
  { to: '/tasks', label: 'Tasks', short: 'Tasks', Icon: TasksIcon },
  { to: '/projects', label: 'Projects', short: 'Projects', Icon: FolderIcon },
  { to: '/pipeline', label: 'Pipeline', short: 'Pipeline', Icon: StoreIcon },
  { to: '/checkin', label: 'Weekly check-in', short: 'Check-in', Icon: NoteIcon },
]

export default function Layout() {
  const { me, signOut } = useAuth()
  const { pathname } = useLocation()
  const [pwOpen, setPwOpen] = useState(false)

  // Browser tab title, e.g. "Pipeline · Agency HQ"
  useEffect(() => {
    const page = NAV.find((n) => (n.end ? pathname === n.to : pathname.startsWith(n.to)))
    document.title = page ? `${page.label} · ${AGENCY_NAME}` : AGENCY_NAME
  }, [pathname])

  return (
    <div className="min-h-screen md:flex">
      {/* Sidebar (tablet / desktop) */}
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col border-r border-zinc-800/70 bg-zinc-950/55 p-4 backdrop-blur-md md:flex">
        <div className="mb-8 flex items-center gap-2 px-2">
          <BatBadge size="sm" />
          <span className="font-display text-lg font-semibold">{AGENCY_NAME}</span>
        </div>
        <nav className="flex flex-1 flex-col gap-1">
          {NAV.map(({ to, label, Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3 py-2 text-sm transition ${
                  isActive ? 'bg-zinc-800 text-white' : 'text-zinc-400 hover:bg-zinc-900 hover:text-zinc-200'
                }`
              }
            >
              <Icon />
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="mb-3 flex flex-col items-center text-center">
          <Campfire className="h-12 w-14" />
          <p className="mt-1 text-xs text-zinc-500">The fire's lit. Welcome back.</p>
        </div>
        <div className="border-t border-zinc-800 pt-4">
          <div className="px-2 text-sm font-medium">{me?.display_name}</div>
          <div className="truncate px-2 text-xs text-zinc-500">{me?.email}</div>
          <button onClick={() => setPwOpen(true)} className="btn-ghost mt-2 w-full justify-start px-2 text-sm">
            Change password
          </button>
          <button onClick={signOut} className="btn-ghost w-full justify-start px-2">
            <LogoutIcon /> Sign out
          </button>
        </div>
      </aside>

      {/* Top bar (phone) */}
      <header
        className="sticky top-0 z-20 flex items-center justify-between border-b border-zinc-800 bg-zinc-950/90 px-4 pb-3 backdrop-blur md:hidden"
        style={{ paddingTop: 'max(0.75rem, env(safe-area-inset-top))' }}
      >
        <div className="flex items-center gap-2">
          <BatBadge size="sm" />
          <span className="font-display text-lg font-semibold">{AGENCY_NAME}</span>
        </div>
        <div className="flex items-center gap-1">
          <button onClick={() => setPwOpen(true)} className="btn-ghost px-2 py-1.5 text-xs">
            Password
          </button>
          <button onClick={signOut} className="btn-ghost px-2 py-1.5" aria-label="Sign out">
            <LogoutIcon />
          </button>
        </div>
      </header>

      <main className="mx-auto w-full min-w-0 max-w-6xl flex-1 px-4 pb-28 pt-5 md:px-8 md:pb-10 md:pt-8">
        <Outlet />
      </main>

      {/* Bottom tab bar (phone) */}
      <nav
        className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 border-t border-zinc-800 bg-zinc-950/95 backdrop-blur md:hidden"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      >
        {NAV.map(({ to, short, Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              `flex flex-col items-center gap-1 py-2.5 text-[11px] ${isActive ? 'text-indigo-300' : 'text-zinc-500'}`
            }
          >
            <Icon />
            {short}
          </NavLink>
        ))}
      </nav>
      {pwOpen && <PasswordModal onClose={() => setPwOpen(false)} />}
    </div>
  )
}
