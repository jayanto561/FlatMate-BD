import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { enablePush, pushState, type PushState } from '@shared'

/**
 * Button that turns browser push on for the signed-in user. Hidden until a Web Push key is set
 * (VITE_FIREBASE_VAPID_KEY) and on browsers without push.
 */
export function PushToggle({ uid }: { uid: string }) {
  const { t } = useTranslation()
  const vapidKey = import.meta.env.VITE_FIREBASE_VAPID_KEY
  const [state, setState] = useState<PushState | 'loading'>('loading')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  useEffect(() => {
    let live = true
    void pushState().then((s) => live && setState(s))
    return () => {
      live = false
    }
  }, [])
  if (!vapidKey || state === 'loading' || state === 'unsupported') return null
  async function turnOn() {
    if (!vapidKey) return
    setBusy(true)
    setError('')
    try {
      setState(await enablePush(uid, vapidKey))
    } catch (e) {
      setError(e instanceof Error ? e.message : t('notifications.pushFailed'))
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="push-toggle">
      {state === 'blocked' ? (
        <p>{t('notifications.pushBlocked')}</p>
      ) : (
        <button type="button" disabled={busy} onClick={() => void turnOn()}>
          {state === 'on'
            ? t('notifications.pushRefresh')
            : t('notifications.pushEnable')}
        </button>
      )}
      {error && <p role="alert">{error}</p>}
    </div>
  )
}
