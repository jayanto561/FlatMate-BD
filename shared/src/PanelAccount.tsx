import { useEffect, useId, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import type { User } from './auth'
import { signInWithGoogle, signOutUser } from './auth'
import { EmailTestLogin } from './dev/EmailTestLogin'
import './panel-account.css'

/** Compact account disclosure shared by the owner and administrator headers. */
export function PanelAccount({
  user,
  role,
  loading = false,
  renderNavigation,
  onSignOut = signOutUser,
  emulatorLogin = false,
}: {
  user: User | null
  role: string
  emulatorLogin?: boolean
  loading?: boolean
  renderNavigation?: (close: () => void) => ReactNode
  onSignOut?: () => Promise<void>
}) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [failedPhoto, setFailedPhoto] = useState('')
  const [openFor, setOpenFor] = useState<string | null>(null)
  const container = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const panelId = useId()
  const open = !!user && openFor === user.uid
  const photo =
    user?.photoURL ||
    user?.providerData.find((p) => p.providerId === 'google.com')?.photoURL ||
    ''
  const name = user?.displayName?.trim() || user?.email?.split('@')[0] || role
  const initials = name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase()
  useEffect(() => {
    if (!open) return
    function outside(e: PointerEvent) {
      if (e.target instanceof Node && !container.current?.contains(e.target))
        setOpenFor(null)
    }
    function escape(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setOpenFor(null)
        trigger.current?.focus()
      }
    }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('keydown', escape)
    }
  }, [open])
  async function action() {
    setBusy(true)
    setError('')
    try {
      if (user) await onSignOut()
      else await signInWithGoogle()
      setOpenFor(null)
    } catch (e) {
      if ((e as { code?: string }).code !== 'auth/popup-closed-by-user')
        setError(
          user
            ? 'Could not sign out. Please try again.'
            : 'Could not sign in with Google. Please try again.',
        )
    } finally {
      setBusy(false)
    }
  }
  return (
    <div
      className="panel-account"
      ref={container}
      role="group"
      aria-label={`${role} account`}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOpenFor(null)
      }}
    >
      {loading ? (
        <span className="panel-account-loading" role="status">
          Checking sign-in…
        </span>
      ) : user ? (
        <>
          <button
            ref={trigger}
            className={`panel-account-trigger${open ? ' is-open' : ''}`}
            type="button"
            aria-expanded={open}
            aria-controls={panelId}
            aria-label={`Account options for ${name}`}
            onClick={() => setOpenFor(open ? null : user.uid)}
          >
            <span className="panel-account-avatar" aria-hidden="true">
              {photo && failedPhoto !== photo ? (
                <img
                  src={photo}
                  alt=""
                  referrerPolicy="no-referrer"
                  width={34}
                  height={34}
                  onError={() => setFailedPhoto(photo)}
                />
              ) : (
                initials
              )}
            </span>
            <span className="panel-account-compact">
              <strong>{name}</strong>
              <small>{role}</small>
            </span>
            <svg
              className="panel-account-chevron"
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              aria-hidden="true"
            >
              <path
                d="m7 10 5 5 5-5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
          {open && (
            <div
              id={panelId}
              className="panel-account-popover"
              role="region"
              aria-label="Account details"
            >
              <div className="panel-account-details">
                <span className="panel-account-caption">SIGNED IN AS</span>
                <strong>{name}</strong>
                <span className="panel-account-email">{user.email}</span>
                <span className="panel-account-role">{role}</span>
              </div>
              {renderNavigation && (
                <div
                  className="panel-account-navigation"
                  role="navigation"
                  aria-label="Account navigation"
                >
                  {renderNavigation(() => setOpenFor(null))}
                </div>
              )}
              <button
                className="panel-account-signout"
                type="button"
                disabled={busy}
                onClick={action}
              >
                <svg
                  width="17"
                  height="17"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  aria-hidden="true"
                >
                  <path
                    d="M9 5H5v14h4m6-12 5 5-5 5m-9-5h14"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                {busy ? 'Signing out…' : 'Sign out'}
              </button>
              {error && (
                <p className="panel-account-error" role="alert">
                  {error}
                </p>
              )}
            </div>
          )}
        </>
      ) : (
        <button
          className="panel-account-login"
          type="button"
          disabled={busy}
          onClick={action}
        >
          {busy ? 'Signing in…' : 'Sign in with Google'}
        </button>
      )}
      {!user && <EmailTestLogin enabled={emulatorLogin} />}
      {error && !open && (
        <p className="panel-account-floating-error" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}
