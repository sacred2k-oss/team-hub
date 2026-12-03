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
import { DataProvider } from './lib/data'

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
      <Route element={<DataProvider><Layout /></DataProvider>}>
        <Route index element={<Dashboard />} />
        <Route path="tasks" element={<Tasks />} />
        <Route path="projects" element={<Projects />} />
        <Route path="pipeline" element={<Pipeline />} />
        <Route path="checkin" element={<Checkin />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}
