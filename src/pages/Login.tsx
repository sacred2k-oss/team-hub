import { useState, type FormEvent } from 'react'
import { supabase } from '../lib/supabase'
import { AGENCY_NAME } from '../config'

export default function Login() {
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [sent, setSent] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function sendLink(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim().toLowerCase(),
      options: {
        // Never create new accounts from the login page.
        shouldCreateUser: false,
        // Come back to this exact site after clicking the link.
        emailRedirectTo: window.location.origin + window.location.pathname,
      },
    })
    setBusy(false)
    if (error) {
      // Supabase says "Signups not allowed" for unknown emails. Keep the message vague.
      setError(
        /signup|not allowed|not found/i.test(error.message)
          ? "This email can't sign in here."
          : error.message,
      )
    } else {
      setSent(true)
    }
  }

  async function verifyCode(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    const { error } = await supabase.auth.verifyOtp({
      email: email.trim().toLowerCase(),
      token: code.trim(),
      type: 'email',
    })
    setBusy(false)
    if (error) setError('That code is wrong or expired. Request a new one.')
  }

  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex flex-col items-center text-center">
          <div className="mb-4 h-12 w-12 rounded-2xl bg-indigo-500" />
          <h1 className="text-2xl font-semibold">{AGENCY_NAME}</h1>
          <p className="mt-1 text-sm text-zinc-400">Private team workspace</p>
        </div>

        {!sent ? (
          <form onSubmit={sendLink} className="card space-y-4">
            <div>
              <label className="label" htmlFor="email">Email</label>
              <input
                id="email"
                type="email"
                required
                autoComplete="email"
                inputMode="email"
                className="input"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <button className="btn-primary w-full" disabled={busy}>
              {busy ? 'Sending…' : 'Send login link'}
            </button>
            {error && <p className="text-sm text-red-400">{error}</p>}
          </form>
        ) : (
          <div className="card space-y-4">
            <p className="text-sm leading-relaxed text-zinc-300">
              Check your inbox at <span className="font-medium text-white">{email}</span>.
              Click the link in the email, <span className="text-zinc-400">or</span> type the
              6-digit code from the email here:
            </p>
            <form onSubmit={verifyCode} className="space-y-3">
              <input
                className="input text-center text-lg tracking-[0.4em]"
                inputMode="numeric"
                autoComplete="one-time-code"
                placeholder="123456"
                maxLength={10}
                value={code}
                onChange={(e) => setCode(e.target.value)}
              />
              <button className="btn-primary w-full" disabled={busy || code.trim().length < 6}>
                {busy ? 'Checking…' : 'Log in with code'}
              </button>
            </form>
            {error && <p className="text-sm text-red-400">{error}</p>}
            <button
              className="btn-ghost w-full"
              onClick={() => {
                setSent(false)
                setCode('')
                setError(null)
              }}
            >
              Use a different email
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
