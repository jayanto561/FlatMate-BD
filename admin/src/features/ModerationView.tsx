/**
 * Admin moderation queues: open reports and pending ID reviews.
 * Decisions are recorded with the reviewer's uid. ID photos are deleted when a decision is made.
 */
import { useEffect, useState } from 'react'
import { getDownloadURL, getStorage, ref } from 'firebase/storage'
import {
  REPORT_REASON_LABELS,
  decideVerification,
  resolveReport,
  watchOpenReports,
  watchVerifications,
  type ReportDoc,
  type ReportReason,
  type VerificationDoc,
} from '@shared'

export function ModerationView({ adminUid }: { adminUid: string }) {
  const [section, setSection] = useState<'reports' | 'verifications'>('reports')
  return (
    <section className="moderation" aria-label="Moderation">
      <div className="tabs">
        <button
          aria-pressed={section === 'reports'}
          onClick={() => setSection('reports')}
        >
          Open reports
        </button>
        <button
          aria-pressed={section === 'verifications'}
          onClick={() => setSection('verifications')}
        >
          ID reviews
        </button>
      </div>
      {section === 'reports' ? (
        <ReportsQueue adminUid={adminUid} />
      ) : (
        <VerificationsQueue adminUid={adminUid} />
      )}
    </section>
  )
}

function ReportsQueue({ adminUid }: { adminUid: string }) {
  const [items, setItems] = useState<ReportDoc[]>([])
  const [error, setError] = useState('')
  const [notes, setNotes] = useState<Record<string, string>>({})
  const [busyId, setBusyId] = useState('')
  useEffect(() => watchOpenReports(setItems, (e) => setError(e.message)), [])
  return (
    <div>
      {error && <p role="alert">{error}</p>}
      {items.length === 0 && <p>No open reports.</p>}
      <ul className="moderation-list">
        {items.map((r) => (
          <li key={r.id} className="moderation-card">
            <div className="moderation-card__heading">
              <strong>
                {REPORT_REASON_LABELS[r.reason as ReportReason] ?? r.reason}
              </strong>
              <span>
                on {r.targetType} <code>{r.targetId}</code>
              </span>
            </div>
            {r.details && (
              <p className="moderation-card__description">“{r.details}”</p>
            )}
            <label className="moderation-card__note">
              Note
              <input
                value={notes[r.id] ?? ''}
                onChange={(e) => setNotes({ ...notes, [r.id]: e.target.value })}
              />
            </label>
            <div className="moderation-card__actions">
              <button
                type="button"
                className="primary moderation-action"
                disabled={busyId === r.id}
                aria-busy={busyId === r.id}
                onClick={() => {
                  setBusyId(r.id)
                  void resolveReport(r.id, adminUid, notes[r.id] ?? '')
                    .catch((e: Error) => setError(e.message))
                    .finally(() => setBusyId(''))
                }}
              >
                {busyId === r.id ? 'Saving…' : 'Mark resolved'}
              </button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}

function VerificationsQueue({ adminUid }: { adminUid: string }) {
  const [items, setItems] = useState<VerificationDoc[]>([])
  const [error, setError] = useState('')
  useEffect(
    () => watchVerifications('pending', setItems, (e) => setError(e.message)),
    [],
  )
  return (
    <div>
      {error && <p role="alert">{error}</p>}
      {items.length === 0 && <p>No IDs waiting for review.</p>}
      <ul className="moderation-list">
        {items.map((v) => (
          <VerificationRow
            key={v.uid}
            item={v}
            adminUid={adminUid}
            onError={setError}
          />
        ))}
      </ul>
    </div>
  )
}

function VerificationRow({
  item,
  adminUid,
  onError,
}: {
  item: VerificationDoc
  adminUid: string
  onError: (m: string) => void
}) {
  const [src, setSrc] = useState('')
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    let live = true
    if (item.storagePath) {
      getDownloadURL(ref(getStorage(), item.storagePath))
        .then((u) => live && setSrc(u))
        .catch(() => live && setSrc(''))
    }
    return () => {
      live = false
    }
  }, [item.storagePath])
  async function decide(decision: 'verified' | 'rejected') {
    setBusy(true)
    try {
      await decideVerification(
        item,
        adminUid,
        decision,
        decision === 'rejected' ? reason : '',
      )
    } catch (e) {
      onError(e instanceof Error ? e.message : 'Decision not saved.')
    } finally {
      setBusy(false)
    }
  }
  return (
    <li className="moderation-card">
      <code className="moderation-card__id">{item.uid}</code>
      {src ? (
        <img src={src} alt="Submitted ID" className="id-preview" />
      ) : (
        <p>Preview unavailable.</p>
      )}
      <label>
        Reason if rejected
        <input value={reason} onChange={(e) => setReason(e.target.value)} />
      </label>
      <div className="moderation-card__actions">
        <button
          type="button"
          className="primary moderation-action"
          disabled={busy}
          aria-busy={busy}
          onClick={() => void decide('verified')}
        >
          {busy ? 'Saving…' : 'Approve'}
        </button>
        <button
          type="button"
          className="secondary moderation-action"
          disabled={busy || !reason.trim()}
          aria-busy={busy}
          onClick={() => void decide('rejected')}
        >
          {busy ? 'Saving…' : 'Reject'}
        </button>
      </div>
    </li>
  )
}
