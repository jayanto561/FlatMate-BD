import { getFirestore } from 'firebase-admin/firestore'
import { onDocumentCreated } from 'firebase-functions/v2/firestore'
import { notificationFor } from './logic.ts'
import { writeNotification } from './write.ts'

/** New message: tell the other participant. Runs in asia-southeast1 next to the data. */
export const notifyOnMessage = onDocumentCreated(
  {
    document: 'conversations/{conversationId}/messages/{messageId}',
    region: 'asia-southeast1',
  },
  async (event) => {
    const senderUid = event.data?.get('senderUid') as string | undefined
    const conversationId = event.params.conversationId
    const conv = await getFirestore()
      .collection('conversations')
      .doc(conversationId)
      .get()
    const participants =
      (conv.get('participants') as string[] | undefined) ?? []
    const recipient = participants.find((p) => p !== senderUid)
    if (!recipient) return
    await writeNotification(
      recipient,
      notificationFor('message', { conversationId }),
    )
  },
)

/** New seat request: tell the poster. */
export const notifyOnSeatRequest = onDocumentCreated(
  { document: 'seatRequests/{requestId}', region: 'asia-southeast1' },
  async (event) => {
    const data = event.data?.data() as
      { ownerUid?: string; listingTitle?: string; seats?: number } | undefined
    if (!data?.ownerUid) return
    await writeNotification(
      data.ownerUid,
      notificationFor('seat-request', {
        listingTitle: data.listingTitle,
        seats: data.seats,
      }),
    )
  },
)
