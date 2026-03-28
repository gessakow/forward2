import { useState } from 'react'
import { supabase } from '../lib/supabase'

export function SignIn() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [mode, setMode] = useState<'signin' | 'signup'>('signin')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function submit() {
    setError(null)
    setBusy(true)
    try {
      if (mode === 'signup') {
        const { error: e } = await supabase.auth.signUp({ email, password })
        if (e) throw e
      } else {
        const { error: e } = await supabase.auth.signInWithPassword({
          email,
          password,
        })
        if (e) throw e
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Auth failed')
    } finally {
      setBusy(false)
    }
  }

  async function google() {
    setError(null)
    const { error: e } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin },
    })
    if (e) setError(e.message)
  }

  return (
    <div
      className="flex min-h-full flex-col items-center justify-center px-6 py-12"
      style={{ backgroundColor: '#161412' }}
    >
      <h1 className="mb-2 text-xl font-medium" style={{ color: '#E8C98A' }}>
        Forward
      </h1>
      <p className="mb-8 text-center text-sm" style={{ color: '#B8B0A8' }}>
        Sign in to continue
      </p>
      <form
        className="w-full max-w-sm space-y-3"
        onSubmit={(e) => {
          e.preventDefault()
          void submit()
        }}
      >
        <input
          type="email"
          autoComplete="email"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full rounded border px-3 py-2 text-sm outline-none"
          style={{
            backgroundColor: '#1C1916',
            borderColor: '#2E2A26',
            color: '#E8E0D6',
          }}
        />
        <input
          type="password"
          autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="w-full rounded border px-3 py-2 text-sm outline-none"
          style={{
            backgroundColor: '#1C1916',
            borderColor: '#2E2A26',
            color: '#E8E0D6',
          }}
        />
        {error ? (
          <p className="text-sm" style={{ color: '#C07070' }}>
            {error}
          </p>
        ) : null}
        <button
          type="submit"
          disabled={busy || !email || !password}
          className="w-full rounded py-2.5 text-sm font-medium"
          style={{
            backgroundColor: '#E8C98A',
            color: '#1A1208',
            opacity: busy || !email || !password ? 0.4 : 1,
          }}
        >
          {mode === 'signup' ? 'Create account' : 'Sign in'}
        </button>
      </form>
      <button
        type="button"
        className="mt-3 w-full max-w-sm rounded py-2.5 text-sm"
        style={{
          backgroundColor: '#1C1916',
          color: '#B8B0A8',
          borderWidth: 1,
          borderStyle: 'solid',
          borderColor: '#2E2A26',
        }}
        onClick={() => setMode(mode === 'signin' ? 'signup' : 'signin')}
      >
        {mode === 'signin' ? 'Need an account? Sign up' : 'Have an account? Sign in'}
      </button>
      <button
        type="button"
        className="mt-4 w-full max-w-sm rounded py-2.5 text-sm font-medium"
        style={{
          backgroundColor: '#101820',
          color: '#6A9EC8',
          borderWidth: 1,
          borderStyle: 'solid',
          borderColor: '#1A2E40',
        }}
        onClick={() => void google()}
      >
        Continue with Google
      </button>
    </div>
  )
}
