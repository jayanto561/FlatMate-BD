import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ReportButton,
  VerifiedBadge,
  requestSeat,
  startConversation,
  type MatchListing,
} from '@shared'
import { useAuthContext } from '../account/AuthContext'
import { Trans, useTranslation } from 'react-i18next'
import './contact-poster.css'

/** Message the poster and request a seat. Both need a signed-in user; rules and the server re-check everything. */
export function ContactPoster({ listing }: { listing: MatchListing }) {
  const { user } = useAuthContext()
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')

  if (!user)
    return (
      <p>
        <Trans
          i18nKey="contact.signIn"
          components={{ lnk: <Link to="/login" /> }}
        />
      </p>
    )

  const requester = { uid: user.uid, name: user.displayName || 'Student' }
  const poster = {
    id: listing.id,
    title: listing.title,
    authorUid: listing.authorUid,
    authorName: listing.authorName ?? 'Poster',
    status: listing.status ?? 'approved',
    seats: listing.seats,
  }

  async function run(action: () => Promise<void>) {
    setBusy(true)
    setError('')
    setNotice('')
    try {
      await action()
    } catch (e) {
      setError(e instanceof Error ? e.message : t('contact.error'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <section aria-label={t('contact.region')} className="contact-poster">
      <div className="contact-poster__actions">
        <button
          type="button"
          className="contact-action contact-action--message"
          disabled={busy}
          onClick={() =>
            void run(async () => {
              const id = await startConversation(poster, requester)
              navigate(`/messages/${id}`)
            })
          }
        >
          {t('contact.message')}
        </button>
        <button
          type="button"
          className="contact-action contact-action--primary"
          disabled={busy || listing.seats < 1}
          onClick={() =>
            void run(async () => {
              await requestSeat(poster, requester, 1)
              setNotice(t('contact.seatSent'))
            })
          }
        >
          {t('contact.requestSeat')}
        </button>
        <Link
          className="contact-action contact-action--messages"
          to="/messages"
        >
          {t('contact.myMessages')}
        </Link>
        <ReportButton
          targetType="listing"
          targetId={listing.id}
          label={t('contact.reportListing')}
          labels={{
            reason: t('report.reason'),
            reasons: {
              spam: t('report.reasons.spam'),
              scam: t('report.reasons.scam'),
              'fake-listing': t('report.reasons.fake-listing'),
              harassment: t('report.reasons.harassment'),
              unsafe: t('report.reasons.unsafe'),
              other: t('report.reasons.other'),
            },
            details: t('report.details'),
            send: t('report.send'),
            sending: t('report.sending'),
            thanks: t('report.thanks'),
            notSent: t('report.notSent'),
          }}
        />
      </div>
      <VerifiedBadge
        uid={listing.authorUid}
        labels={{ verified: t('contact.verified') }}
      />
      {notice && <p role="status">{notice}</p>}
      {error && <p role="alert">{error}</p>}
    </section>
  )
}
