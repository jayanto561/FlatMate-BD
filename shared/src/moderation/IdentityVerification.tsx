import { useEffect, useState, type ChangeEvent } from 'react'
import { doc, onSnapshot } from 'firebase/firestore'
import { getDb } from '../db'
import { submitIdentity, type VerificationStatus } from './moderation-store'
import { validateIdFile } from './moderation-core'
import { IDENTITY_LABELS, type IdentityLabels } from './labels'

/** Upload a photo of your ID. It is kept private and deleted after review. Nothing is shown publicly except a badge. */
export function IdentityVerification({
  uid,
  labels,
}: {
  uid: string
  labels?: Partial<IdentityLabels>
}) {
  const l = { ...IDENTITY_LABELS, ...labels }
  const [status, setStatus] = useState<VerificationStatus | 'none'>('none')
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  useEffect(
    () =>
      onSnapshot(
        doc(getDb(), 'identityVerifications', uid),
        (s) => {
          const d = s.data() as
            { status?: VerificationStatus; reason?: string } | undefined
          setStatus(d?.status ?? 'none')
          setReason(d?.reason ?? '')
        },
        (e) => setError(e.message),
      ),
    [uid],
  )
  async function onPick(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setBusy(true)
    setError('')
    setNotice('')
    try {
      validateIdFile(file)
      await submitIdentity(uid, file)
      setNotice(l.thanks)
    } catch (err) {
      setError(err instanceof Error ? err.message : l.uploadFailed)
    } finally {
      setBusy(false)
      e.target.value = ''
    }
  }
  return (
    <section aria-label={l.region} className="identity-box">
      <h2>{l.title}</h2>
      <p>
        {l.status} <strong>{l.statuses[status]}</strong>
      </p>
      {status === 'rejected' && reason && <p>{reason}</p>}
      {(status === 'none' || status === 'rejected') && (
        <label>
          {l.upload}
          <input
            type="file"
            accept="image/jpeg,image/png"
            disabled={busy}
            onChange={onPick}
          />
        </label>
      )}
      {notice && <p role="status">{notice}</p>}
      {error && <p role="alert">{error}</p>}
    </section>
  )
}
