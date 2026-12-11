import { useEffect, useState } from 'react'
import {
  decideSeatRequest,
  watchSeatRequests,
  cancelSeatRequest,
  type OwnerSeatDecision,
  type SeatRequestDoc,
} from './messaging-store'
import { SEAT_LABELS, type SeatLabels } from './labels'
import './messaging.css'

const ACTIONS: Record<
  string,
  { label: 'accept' | 'decline' | 'release'; decision: OwnerSeatDecision }[]
> = {
  pending: [
    { label: 'accept', decision: 'accepted' },
    { label: 'decline', decision: 'declined' },
  ],
  accepted: [{ label: 'release', decision: 'released' }],
}

/** Owner view: incoming seat requests with accept, decline and release. */
export function OwnerSeatRequests({
  uid,
  labels,
}: {
  uid: string
  labels?: Partial<SeatLabels>
}) {
  const l = { ...SEAT_LABELS, ...labels }
  const [items, setItems] = useState<SeatRequestDoc[]>([])
  const [error, setError] = useState('')
  const [busyId, setBusyId] = useState('')
  useEffect(
    () => watchSeatRequests(uid, 'owner', setItems, (e) => setError(e.message)),
    [uid],
  )
  async function act(id: string, decision: OwnerSeatDecision) {
    setBusyId(id)
    setError('')
    try {
      await decideSeatRequest(id, decision)
    } catch (e) {
      setError(e instanceof Error ? e.message : l.updateFailed)
    } finally {
      setBusyId('')
    }
  }
  return (
    <section aria-label={l.ownerTitle}>
      <h2>{l.ownerTitle}</h2>
      {error && <p role="alert">{error}</p>}
      {items.length === 0 && <p>{l.empty}</p>}
      <ul className="seat-list">
        {items.map((r) => (
          <li key={r.id} className="seat-card">
            <div className="seat-card__summary">
              <strong>{r.requesterName}</strong>
              <span>{l.ownerLine(r.seats, r.listingTitle)}</span>
            </div>
            <em className={`seat-status seat-status--${r.status}`}>
              {l.status[r.status] ?? r.status}
            </em>
            {(ACTIONS[r.status] ?? []).length > 0 && (
              <div className="seat-card__actions">
                {(ACTIONS[r.status] ?? []).map((a) => (
                  <button
                    key={a.decision}
                    type="button"
                    className={`seat-action seat-action--${a.label}`}
                    disabled={busyId === r.id}
                    onClick={() => void act(r.id, a.decision)}
                  >
                    {l[a.label]}
                  </button>
                ))}
              </div>
            )}
          </li>
        ))}
      </ul>
    </section>
  )
}

/** Requester view: their own seat requests, with cancel while pending. */
export function MySeatRequests({
  uid,
  labels,
}: {
  uid: string
  labels?: Partial<SeatLabels>
}) {
  const l = { ...SEAT_LABELS, ...labels }
  const [items, setItems] = useState<SeatRequestDoc[]>([])
  const [error, setError] = useState('')
  useEffect(
    () =>
      watchSeatRequests(uid, 'requester', setItems, (e) => setError(e.message)),
    [uid],
  )
  return (
    <section aria-label={l.myTitle}>
      <h2>{l.myTitle}</h2>
      {error && <p role="alert">{error}</p>}
      <ul className="seat-list">
        {items.map((r) => (
          <li key={r.id} className="seat-card">
            <div className="seat-card__summary">
              <strong>{l.myLine(r.listingTitle, r.seats)}</strong>
            </div>
            <em className={`seat-status seat-status--${r.status}`}>
              {l.status[r.status] ?? r.status}
            </em>
            {r.status === 'pending' && (
              <button
                type="button"
                className="seat-action seat-action--cancel"
                onClick={() =>
                  void cancelSeatRequest(r.id).catch((e: Error) =>
                    setError(e.message),
                  )
                }
              >
                {l.cancel}
              </button>
            )}
          </li>
        ))}
      </ul>
    </section>
  )
}
