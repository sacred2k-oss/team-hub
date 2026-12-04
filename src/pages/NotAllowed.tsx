import { useAuth } from '../lib/auth'
import { FullScreenMessage } from '../components/ui'

export default function NotAllowed() {
  const { session, signOut } = useAuth()
  return (
    <FullScreenMessage title="No access">
      <p>
        You're logged in as <span className="text-zinc-200">{session?.user.email}</span>, but this
        email isn't on the team list, so you can't see anything here.
      </p>
      <p className="mt-2 text-sm text-zinc-500">
        Just added it in Supabase? Tap "Check again" (no new login email needed).
      </p>
      <div className="mt-4 flex gap-2">
        <button onClick={() => window.location.reload()} className="btn-primary">Check again</button>
        <button onClick={signOut} className="btn-ghost">Sign out</button>
      </div>
    </FullScreenMessage>
  )
}
