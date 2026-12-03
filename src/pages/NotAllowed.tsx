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
      <button onClick={signOut} className="btn-primary mt-4">Sign out</button>
    </FullScreenMessage>
  )
}
