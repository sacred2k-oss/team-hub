import { useState, type FormEvent } from 'react'
import { supabase } from '../lib/supabase'
import { AGENCY_NAME } from '../config'
import { BatBadge } from '../components/BatLogo'
import Verse from '../components/Verse'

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
    <div className="flex min-h-screen items-center justify-center px-4 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-px flex items-center justify-between bg-indigo-500 px-3 py-1.5 font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-black">
          <span className="flex items-center gap-2">
            <BatBadge size="sm" plain /> {AGENCY_NAME}
          </span>
          <span>Secure login</span>
        </div>
        <div className="mb-4 border border-t-0 border-zinc-800 bg-zinc-950 px-4 py-5 text-center">
          <Verse />
        </div>

        <form onSubmit={logIn} className="card space-y-4 border-zinc-800">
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
            {busy ? 'Logging in…' : 'Log in <GO>'}
          </button>
          {error && <p className="text-sm text-red-400">{error}</p>}
        </form>
        <p className="mt-2 text-center text-xs text-zinc-500">
          Forgot your password? Ask your partner to reset it in Supabase.
        </p>
      </div>
    </div>
  )
}
