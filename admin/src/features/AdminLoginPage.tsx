/**
 * AdminLoginPage – Email & password sign-in gate for the FlatMate BD Admin portal.
 */

import { useState, type FormEvent } from 'react'
import { signInWithEmail, signInWithGoogle } from '@shared'

interface AdminLoginPageProps {
  externalError?: string | null
}

function mapAuthError(err: unknown): string {
  const code = (err as { code?: string })?.code ?? ''
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/user-not-found':
    case 'auth/wrong-password':
      return 'Invalid email or password. Please check your credentials.'
    case 'auth/invalid-email':
      return 'Please enter a valid email address.'
    case 'auth/too-many-requests':
      return 'Too many failed attempts. Please wait a moment and try again.'
    case 'auth/user-disabled':
      return 'This account has been disabled.'
    default:
      return err instanceof Error
        ? err.message
        : 'Sign-in failed. Please try again.'
  }
}

export function AdminLoginPage({ externalError }: AdminLoginPageProps) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const displayError = error ?? externalError ?? null

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError(null)
    setBusy(true)
    try {
      await signInWithEmail(email.trim(), password)
    } catch (err: unknown) {
      setError(mapAuthError(err))
    } finally {
      setBusy(false)
    }
  }

  async function handleGoogleLogin() {
    setError(null)
    setBusy(true)
    try {
      await signInWithGoogle()
    } catch (err) {
      if ((err as { code?: string }).code !== 'auth/popup-closed-by-user')
        setError(mapAuthError(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="admin-login-shell">
      <div className="admin-login-card">
        <div className="admin-login-brand">
          <span aria-hidden="true">⌂</span> FlatMate<span>BD</span>
        </div>
        <p className="eyebrow">SUPER ADMIN WORKSPACE</p>
        <h1>Admin sign in</h1>
        <p className="admin-login-sub">
          Sign in with your administrator Google account or email and password
          to manage submissions and users.
        </p>

        {displayError && (
          <p className="u-error" role="alert">
            {displayError}
          </p>
        )}

        <button
          className="primary admin-google-login"
          type="button"
          disabled={busy}
          onClick={handleGoogleLogin}
        >
          {busy ? 'Signing in…' : 'Sign in with Google'}
        </button>
        <p className="admin-login-divider">or use email and password</p>
        <form className="admin-login-form" onSubmit={handleSubmit}>
          <label>
            Admin email
            <input
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@example.com"
              disabled={busy}
            />
          </label>
          <label>
            Password
            <input
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              disabled={busy}
            />
          </label>
          <button
            className="primary admin-login-submit"
            type="submit"
            disabled={busy}
          >
            {busy ? 'Signing in…' : 'Sign in to Admin'}
          </button>
        </form>
      </div>
    </div>
  )
}
