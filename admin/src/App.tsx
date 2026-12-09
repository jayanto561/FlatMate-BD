import { useEffect, useState } from 'react'
import {
  onAuth,
  MatchingReview,
  PanelAccount,
  signOutUser,
  upsertUser,
  type User,
} from '@shared'
import { UsersView } from './features/UsersView'
import { ModerationView } from './features/ModerationView'
import { UniversitiesView } from './features/UniversitiesView'
import { AdminLoginPage } from './features/AdminLoginPage'

const VIEWS = [
  'Live listings',
  'Listing history',
  'Moderation',
  'Universities',
  'Users',
] as const
type View = (typeof VIEWS)[number]

const SUBTITLES: Record<View, string> = {
  'Live listings': 'Review pending rental and roommate posts.',
  'Listing history': 'Browse completed listing reviews.',
  Moderation: 'Open reports and identity reviews.',
  Universities: 'Universities used by student matching and the map.',
  Users:
    'All registered users who signed in through Google. Manage roles, status, and accounts.',
}

export default function App() {
  const [adminUser, setAdminUser] = useState<User | null>(null)
  const [authLoading, setAuthLoading] = useState(true)
  const [authError, setAuthError] = useState<string | null>(null)
  const [view, setView] = useState<View>('Live listings')

  useEffect(() => {
    const unsubscribe = onAuth(async (u) => {
      if (!u) {
        setAdminUser(null)
        setAuthLoading(false)
        return
      }

      try {
        const token = await u.getIdTokenResult(true)
        if (token.claims.admin !== true) {
          await signOutUser()
          setAdminUser(null)
          setAuthError(
            'Access denied. An administrator must grant your account the admin custom claim.',
          )
        } else {
          await upsertUser(
            {
              uid: u.uid,
              displayName: u.displayName ?? 'Admin',
              email: u.email ?? '',
              photoURL: u.photoURL ?? '',
              provider: u.providerData[0]?.providerId ?? 'password',
              role: 'admin',
            },
            'admin',
          )
          setAuthError(null)
          setAdminUser(u)
        }
      } catch (err) {
        console.error('Admin verification failed:', err)
        setAdminUser(null)
        setAuthError('Unable to verify admin access. Please sign in again.')
      } finally {
        setAuthLoading(false)
      }
    })
    return unsubscribe
  }, [])

  if (authLoading) {
    return (
      <div className="admin-login-shell">
        <div className="admin-login-card admin-login-loading">
          <p>Checking administrator session…</p>
        </div>
      </div>
    )
  }

  if (!adminUser) {
    return <AdminLoginPage externalError={authError} />
  }

  return (
    <div className="panel">
      <aside className="sidebar">
        <a className="brand" href="/">
          ⌂ FlatMate<span>BD</span>
        </a>
        <p className="workspace-label">SUPER ADMIN WORKSPACE</p>
        <nav aria-label="Admin navigation">
          {VIEWS.map((v) => (
            <button
              key={v}
              type="button"
              aria-current={view === v ? 'page' : undefined}
              onClick={() => setView(v)}
            >
              {v}
            </button>
          ))}
        </nav>
      </aside>
      <div className="workspace">
        <header className="panel-topbar">
          <span>Platform moderation</span>
          <PanelAccount user={adminUser} role="Super admin" />
        </header>
        <main>
          <p className="eyebrow">KEEP YOUR COMMUNITY IN GOOD HANDS</p>
          <h1>{view}</h1>
          <p className="subtitle">{SUBTITLES[view]}</p>
          {view === 'Live listings' || view === 'Listing history' ? (
            <MatchingReview
              key={`${adminUser.uid}-${view}`}
              uid={adminUser.uid}
              history={view === 'Listing history'}
              mapsApiKey={import.meta.env.VITE_GOOGLE_MAPS_API_KEY ?? ''}
              mapId={import.meta.env.VITE_GOOGLE_MAP_ID}
            />
          ) : view === 'Moderation' ? (
            <ModerationView adminUid={adminUser.uid} />
          ) : view === 'Universities' ? (
            <UniversitiesView />
          ) : (
            <UsersView />
          )}
        </main>
        <footer>FlatMate BD · Super admin workspace</footer>
      </div>
    </div>
  )
}
