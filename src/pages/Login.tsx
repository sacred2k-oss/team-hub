import { useState, type FormEvent } from 'react'
import { supabase } from '../lib/supabase'
import { AGENCY_NAME } from '../config'
import { BatBadge } from '../components/BatLogo'
import Verse from '../components/Verse'
import Campfire from '../components/Campfire'

export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function logIn(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    })
    setBusy(false)
    if (error) {
      setError(
        /invalid login credentials/i.test(error.message)
          ? 'Wrong email or password.'
          : /rate limit|too many/i.test(error.message)
            ? 'Too many tries. Wait a few minutes and try again.'
            : error.message,
      )
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center px-4 pb-40 pt-10">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex flex-col items-center text-center">
          <div className="mb-5"><BatBadge size="lg" /></div>
          <h1 className="font-display text-4xl font-semibold tracking-tight">{AGENCY_NAME}</h1>
          <p className="mt-1 mb-6 text-xs uppercase tracking-[0.25em] text-zinc-500">Private HQ · 2 members</p>
          <Verse />
        </div>

        <form onSubmit={logIn} className="card space-y-4">
          <div>
            <label className="label" htmlFor="email">Email</label>
            <input
              id="email"
              type="email"
              required
              autoComplete="username"
              inputMode="email"
              className="input"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div>
            <div className="flex items-center justify-between">
              <label className="label" htmlFor="password">Password</label>
              <button
                type="button"
                className="mb-1.5 text-xs text-zinc-400 hover:text-zinc-200"
                onClick={() => setShowPassword((v) => !v)}
              >
                {showPassword ? 'Hide' : 'Show'}
              </button>
            </div>
            <input
              id="password"
              type={showPassword ? 'text' : 'password'}
              required
              autoComplete="current-password"
              className="input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          <button className="btn-primary w-full" disabled={busy}>
            {busy ? 'Logging in…' : 'Log in'}
          </button>
          {error && <p className="text-sm text-red-400">{error}</p>}
        </form>
        <div className="mt-6 flex justify-center"><Campfire className="h-16 w-20" /></div>
        <p className="mt-2 text-center text-xs text-zinc-500">
          Forgot your password? Ask your partner to reset it in Supabase.
        </p>
      </div>
    </div>
  )
}
