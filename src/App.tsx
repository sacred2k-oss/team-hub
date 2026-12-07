import { Navigate, Route, Routes } from 'react-router-dom'
import { useAuth } from './lib/auth'
import { isConfigured } from './lib/supabase'
import Layout from './components/Layout'
import { FullScreenMessage, Spinner } from './components/ui'
import Login from './pages/Login'
import NotAllowed from './pages/NotAllowed'
import Dashboard from './pages/Dashboard'
import Tasks from './pages/Tasks'
import Projects from './pages/Projects'
import Pipeline from './pages/Pipeline'
import Checkin from './pages/Checkin'
import Agenda from './pages/Agenda'
import Money from './pages/Money'
import Kit from './pages/Kit'
import Log from './pages/Log'
import Studio from './pages/Studio'
import Clients from './pages/Clients'
import Pitch from './pages/Pitch'
import Quote from './pages/Quote'
import Notes from './pages/Notes'
import Present from './pages/Present'
import StudioPreview from './pages/StudioPreview'
import { DataProvider } from './lib/data'
import { PresenceProvider } from './lib/presence'
import { UIProvider } from './lib/ui'

export default function App() {
  const { status } = useAuth()

  if (!isConfigured) {
    return (
      <FullScreenMessage title="Not connected to Supabase yet">
        The site was built without the Supabase settings. Add the
        <code className="mx-1 rounded bg-zinc-800 px-1.5 py-0.5">VITE_SUPABASE_URL</code> and
        <code className="mx-1 rounded bg-zinc-800 px-1.5 py-0.5">VITE_SUPABASE_ANON_KEY</code>
        secrets in GitHub (see the README), then deploy again.
      </FullScreenMessage>
    )
  }

  if (status === 'loading') {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Spinner />
      </div>
    )
  }
  if (status === 'signed_out') return <Login />
  if (status === 'not_allowed') return <NotAllowed />

  return (
    <Routes>
      <Route
        path="present"
        element={
          <DataProvider>
            <Present />
          </DataProvider>
        }
      />
      <Route
        path="studio/preview/:style"
        element={
          <DataProvider>
            <StudioPreview />
          </DataProvider>
        }
      />
      <Route
        element={
          <DataProvider>
            <PresenceProvider>
              <UIProvider>
                <Layout />
              </UIProvider>
            </PresenceProvider>
          </DataProvider>
        }
      >
        <Route index element={<Dashboard />} />
        <Route path="tasks" element={<Tasks />} />
        <Route path="projects" element={<Projects />} />
        <Route path="pipeline" element={<Pipeline />} />
        <Route path="checkin" element={<Checkin />} />
        <Route path="agenda" element={<Agenda />} />
        <Route path="money" element={<Money />} />
        <Route path="kit" element={<Kit />} />
        <Route path="log" element={<Log />} />
        <Route path="studio" element={<Studio />} />
        <Route path="clients" element={<Clients />} />
        <Route path="pitch" element={<Pitch />} />
        <Route path="quote" element={<Quote />} />
        <Route path="notes" element={<Notes />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}
