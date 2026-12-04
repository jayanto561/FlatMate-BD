import { Link, useLocation } from 'react-router-dom'
import { PanelAccount } from '@shared'
import { useAuthContext } from './AuthContext'

/** Client navigation inside the same compact account control as the other panels. */
export function UserMenu() {
  const { user, logout } = useAuthContext()
  const { pathname } = useLocation()
  if (!user) return null
  return (
    <PanelAccount
      key={`${user.uid}-${pathname}`}
      user={user}
      role="Client"
      onSignOut={logout}
      renderNavigation={(close) => (
        <>
          <Link className="panel-account-link" to="/profile" onClick={close}>
            My Profile<span aria-hidden="true">›</span>
          </Link>
          <Link className="panel-account-link" to="/dashboard" onClick={close}>
            Dashboard<span aria-hidden="true">›</span>
          </Link>
        </>
      )}
    />
  )
}
