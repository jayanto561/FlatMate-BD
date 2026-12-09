import { useEffect, useState, type ReactNode } from 'react'
import {
  markNotificationRead,
  watchNotifications,
  type NotificationDoc,
} from './store'
import './notifications.css'

/** Lists recent notifications. Links are relative paths inside each app, passed in by the caller. */
export function NotificationsPanel({
  uid,
  labels,
  renderLink,
}: {
  uid: string
  labels: { title: string; empty: string; markRead: string; unread: string }
  renderLink?: (href: string, text: string) => ReactNode
}) {
  const [items, setItems] = useState<NotificationDoc[]>([])
  const [error, setError] = useState('')
  useEffect(
    () => watchNotifications(uid, setItems, (e) => setError(e.message)),
    [uid],
  )
  const unread = items.filter((n) => !n.read).length
  return (
    <section aria-label={labels.title} className="notifications">
      <h2>
        {labels.title}
        {unread > 0 && (
          <span
            className="notification-count"
            aria-label={`${unread} ${labels.unread}`}
          >
            {unread}
          </span>
        )}
      </h2>
      {error && <p role="alert">{error}</p>}
      {items.length === 0 && <p>{labels.empty}</p>}
      <ul className="notification-list">
        {items.map((n) => (
          <li key={n.id} className={n.read ? 'read' : 'unread'}>
            <strong>{n.title}</strong>
            <span>{n.body}</span>
            {renderLink ? renderLink(n.link, labels.markRead) : null}
            {!n.read && (
              <button
                type="button"
                className="secondary"
                onClick={() => void markNotificationRead(n.id)}
              >
                {labels.markRead}
              </button>
            )}
          </li>
        ))}
      </ul>
    </section>
  )
}
