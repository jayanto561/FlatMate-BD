import { Link, useLocation } from 'react-router-dom'
import { PanelAccount } from '@shared'
import { useTranslation } from 'react-i18next'
import { useAuthContext } from './AuthContext'

/** Client navigation inside the same compact account control as the other panels. */
export function UserMenu() {
  const { user, logout } = useAuthContext()
  const { pathname } = useLocation()
  const { t } = useTranslation()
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
            {t('menu.profile')}
            <span aria-hidden="true">›</span>
          </Link>
          <Link className="panel-account-link" to="/dashboard" onClick={close}>
            {t('menu.dashboard')}
            <span aria-hidden="true">›</span>
          </Link>
        </>
      )}
    />
  )
}
