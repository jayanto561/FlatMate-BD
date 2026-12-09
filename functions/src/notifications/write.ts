import { FieldValue, getFirestore } from 'firebase-admin/firestore'
import type { NotificationDraft } from './logic.ts'
import { sendPush } from './push.ts'

/**
 * Server-only writes. Clients can read and mark their own notifications as read, nothing else.
 * The same text is also pushed to browsers where the recipient turned push on.
 */
export async function writeNotification(
  recipientUid: string,
  draft: NotificationDraft,
): Promise<void> {
  if (!recipientUid) return
  await getFirestore()
    .collection('notifications')
    .add({
      recipientUid,
      ...draft,
      read: false,
      createdAt: FieldValue.serverTimestamp(),
    })
  await sendPush(recipientUid, draft)
}
