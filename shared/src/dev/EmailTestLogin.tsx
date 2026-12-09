import { useState, type FormEvent } from 'react'
import { signInWithEmail } from '../auth'

/**
 * Email and password sign-in for the Auth emulator only. Rendered when an app passes enabled=true,
 * which each app does only when VITE_USE_EMULATORS=true. Production sign-in stays Google-only.
 */
export function EmailTestLogin({
  enabled,
  onSignedIn,
}: {
  enabled: boolean
  onSignedIn?: () => void
}) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  if (!enabled) return null

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      await signInWithEmail(email.trim(), password)
      onSignedIn?.()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign-in failed.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <form
      onSubmit={onSubmit}
      aria-label="Emulator test sign-in"
      className="emulator-login"
    >
      <p>Test sign-in (emulator only)</p>
      <label>
        Email
        <input
          type="email"
          name="email"
          autoComplete="username"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
      </label>
      <label>
        Password
        <input
          type="password"
          name="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
      </label>
      <button type="submit" disabled={busy}>
        {busy ? 'Signing in…' : 'Sign in with test account'}
      </button>
      {error && <p role="alert">{error}</p>}
    </form>
  )
}
