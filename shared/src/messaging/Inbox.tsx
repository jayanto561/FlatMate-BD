import { useEffect, useState, type FormEvent } from 'react'
import {
  watchMessages,
  watchMyConversations,
  sendMessage,
  type ConversationDoc,
  type MessageDoc,
} from './messaging-store'
import { MAX_MESSAGE_CHARS, otherParticipant } from './messaging-core'
import { BlockButton } from '../moderation/BlockButton'
import { INBOX_LABELS, type InboxLabels } from './labels'
import './messaging.css'

export interface InboxProps {
  uid: string
  activeId?: string
  onOpen: (conversationId: string) => void
  /** Translated text; anything left out stays English. */
  labels?: Partial<InboxLabels>
}

/** Lists the signed-in user's conversations and shows the open thread. Participants only (enforced by rules). */
export function Inbox({ uid, activeId, onOpen, labels }: InboxProps) {
  const l = { ...INBOX_LABELS, ...labels }
  const [items, setItems] = useState<ConversationDoc[]>([])
  const [error, setError] = useState('')
  useEffect(
    () =>
      watchMyConversations(
        uid,
        (next) => {
          setItems(next)
          setError('')
        },
        (e) => setError(e.message),
      ),
    [uid],
  )
  const active = items.find((c) => c.id === activeId)
  return (
    <section className="inbox" aria-label={l.region}>
      {error && <p role="alert">{error}</p>}
      <ul className="inbox-list" aria-label={l.conversations}>
        {items.length === 0 && <li className="inbox-empty">{l.empty}</li>}
        {items.map((c) => {
          const other = otherParticipant(c.participants, uid)
          return (
            <li key={c.id}>
              <button
                type="button"
                className="conversation-card"
                aria-current={c.id === activeId ? 'true' : undefined}
                onClick={() => onOpen(c.id)}
              >
                <strong>
                  {(other && c.participantNames[other]) || l.fallbackName}
                </strong>
                <span>{c.listingTitle}</span>
                {c.lastMessageText && <small>{c.lastMessageText}</small>}
              </button>
            </li>
          )
        })}
      </ul>
      {active ? (
        <>
          <Thread key={active.id} conversation={active} uid={uid} labels={l} />
          {otherParticipant(active.participants, uid) && (
            <BlockButton
              viewerUid={uid}
              otherUid={otherParticipant(active.participants, uid) as string}
              labels={{ block: l.block, unblock: l.unblock }}
            />
          )}
        </>
      ) : (
        <p className="inbox-empty">{l.choose}</p>
      )}
    </section>
  )
}

function Thread({
  conversation,
  uid,
  labels: l,
}: {
  conversation: ConversationDoc
  uid: string
  labels: InboxLabels
}) {
  const [messages, setMessages] = useState<MessageDoc[]>([])
  const [draft, setDraft] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(
    () =>
      watchMessages(conversation.id, setMessages, (e) => setError(e.message)),
    [conversation.id],
  )
  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      await sendMessage(conversation.id, uid, draft)
      setDraft('')
    } catch (err) {
      setError(err instanceof Error ? err.message : l.notSent)
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="thread">
      <h2>{conversation.listingTitle}</h2>
      <ol className="thread-messages" aria-label={l.threadMessages}>
        {messages.map((m) => (
          <li key={m.id} className={m.senderUid === uid ? 'mine' : 'theirs'}>
            {m.text}
          </li>
        ))}
      </ol>
      <form onSubmit={onSubmit} className="thread-form">
        <label>
          {l.message}
          <textarea
            rows={2}
            maxLength={MAX_MESSAGE_CHARS}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
          />
        </label>
        <button type="submit" disabled={busy || !draft.trim()}>
          {busy ? l.sending : l.send}
        </button>
        {error && <p role="alert">{error}</p>}
      </form>
    </div>
  )
}
