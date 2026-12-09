import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { NotificationsPanel } from '@shared'
import { useAuthContext } from '../account/AuthContext'
import { PushToggle } from './PushToggle'

export function NotificationsPage() {
  const { user, loading } = useAuthContext()
  const { t } = useTranslation()
  if (loading) return <p role="status">…</p>
  if (!user)
    return (
      <section className="narrow empty">
        <Link to="/login">{t('messages.signIn')}</Link>
      </section>
    )
  return (
    <section className="narrow">
      <PushToggle uid={user.uid} />
      <NotificationsPanel
        uid={user.uid}
        labels={{
          title: t('notifications.title'),
          empty: t('notifications.empty'),
          markRead: t('notifications.markRead'),
          unread: t('notifications.unread'),
        }}
        renderLink={(href, text) => <Link to={href}>{text}</Link>}
      />
    </section>
  )
}
