import { useState, type FormEvent } from 'react'
import { fileReport } from './moderation-store'
import { REPORT_LABELS, type ReportLabels } from './labels'
import {
  REPORT_REASONS,
  MAX_REPORT_DETAILS,
  type ReportReason,
} from './moderation-core'

/** Report a listing or a person. Server enforces the daily limit and checks the target exists. */
export function ReportButton({
  targetType,
  targetId,
  label = 'Report',
  labels,
}: {
  targetType: 'listing' | 'user'
  targetId: string
  label?: string
  labels?: Partial<ReportLabels>
}) {
  const l = { ...REPORT_LABELS, ...labels }
  const [open, setOpen] = useState(false)
  const [reason, setReason] = useState<ReportReason>('spam')
  const [details, setDetails] = useState('')
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      await fileReport({ targetType, targetId, reason, details })
      setNotice(l.thanks)
      setOpen(false)
      setDetails('')
    } catch (err) {
      setError(err instanceof Error ? err.message : l.notSent)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="report-box">
      <button
        type="button"
        className="secondary"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
      >
        {label}
      </button>
      {open && (
        <form onSubmit={onSubmit} className="report-form">
          <label>
            {l.reason}
            <select
              value={reason}
              onChange={(e) => setReason(e.target.value as ReportReason)}
            >
              {REPORT_REASONS.map((r) => (
                <option key={r} value={r}>
                  {l.reasons[r]}
                </option>
              ))}
            </select>
          </label>
          <label>
            {l.details}
            <textarea
              rows={2}
              maxLength={MAX_REPORT_DETAILS}
              value={details}
              onChange={(e) => setDetails(e.target.value)}
            />
          </label>
          <button type="submit" className="report-submit" disabled={busy}>
            {busy ? l.sending : l.send}
          </button>
        </form>
      )}
      {notice && <p role="status">{notice}</p>}
      {error && <p role="alert">{error}</p>}
    </div>
  )
}
