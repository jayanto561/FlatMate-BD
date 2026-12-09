import { Link, useNavigate, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import {
  IdentityVerification,
  Inbox,
  MySeatRequests,
  type InboxLabels,
  type SeatLabels,
} from '@shared'
import { useAuthContext } from '../account/AuthContext'

/** Translated text for the shared inbox and seat-request components. */
function useMessagingLabels(): {
  inbox: InboxLabels
  seats: SeatLabels
} {
  const { t } = useTranslation()
  return {
    inbox: {
      region: t('messages.title'),
      conversations: t('messages.conversations'),
      empty: t('messages.empty'),
      fallbackName: t('messages.fallbackName'),
      choose: t('messages.choose'),
      threadMessages: t('messages.threadMessages'),
      message: t('messages.message'),
      send: t('messages.send'),
      sending: t('messages.sending'),
      notSent: t('messages.notSent'),
      block: t('block.block'),
      unblock: t('block.unblock'),
    },
    seats: {
      ownerTitle: t('seats.ownerTitle'),
      myTitle: t('messages.mySeatRequests'),
      empty: t('seats.empty'),
      accept: t('seats.accept'),
      decline: t('seats.decline'),
      release: t('seats.release'),
      cancel: t('seats.cancel'),
      updateFailed: t('seats.updateFailed'),
      ownerLine: (count, title) => t('seats.ownerLine', { count, title }),
      myLine: (title, count) => t('seats.myLine', { count, title }),
      status: {
        pending: t('seats.status.pending'),
        accepted: t('seats.status.accepted'),
        declined: t('seats.status.declined'),
        cancelled: t('seats.status.cancelled'),
        released: t('seats.status.released'),
      },
    },
  }
}

export function MessagesPage() {
  const { user, loading } = useAuthContext()
  const { id } = useParams()
  const navigate = useNavigate()
  const { t } = useTranslation()
  const labels = useMessagingLabels()
  if (loading) return <p role="status">{t('messages.loading')}</p>
  if (!user)
    return (
      <section className="narrow empty">
        <h1>{t('messages.title')}</h1>
        <Link to="/login">{t('messages.signIn')}</Link>
      </section>
    )
  return (
    <section className="narrow">
      <Link className="text-link" to="/">
        {t('messages.back')}
      </Link>
      <h1>{t('messages.title')}</h1>
      <Inbox
        uid={user.uid}
        activeId={id}
        onOpen={(c) => navigate(`/messages/${c}`)}
        labels={labels.inbox}
      />
      <MySeatRequests uid={user.uid} labels={labels.seats} />
      <IdentityVerification
        uid={user.uid}
        labels={{
          region: t('identity.region'),
          title: t('identity.title'),
          status: t('identity.status'),
          statuses: {
            none: t('identity.statuses.none'),
            pending: t('identity.statuses.pending'),
            verified: t('identity.statuses.verified'),
            rejected: t('identity.statuses.rejected'),
          },
          upload: t('identity.upload'),
          thanks: t('identity.thanks'),
          uploadFailed: t('identity.uploadFailed'),
        }}
      />
    </section>
  )
}
