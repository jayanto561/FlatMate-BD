import {
  collection,
  doc,
  onSnapshot,
  query,
  updateDoc,
  where,
} from 'firebase/firestore'
import { getDb } from '../db'

export interface NotificationDoc {
  id: string
  kind: 'message' | 'seat-request' | 'seat-decision'
  title: string
  body: string
  link: string
  read: boolean
  createdAt?: { toMillis(): number } | null
}

/** Newest first, sorted in the app so no composite index is needed. */
export function watchNotifications(
  uid: string,
  next: (items: NotificationDoc[]) => void,
  fail: (e: Error) => void,
) {
  return onSnapshot(
    query(
      collection(getDb(), 'notifications'),
      where('recipientUid', '==', uid),
    ),
    (snap) => {
      const items = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<NotificationDoc, 'id'>),
      }))
      items.sort(
        (a, b) =>
          (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0),
      )
      next(items.slice(0, 50))
    },
    fail,
  )
}

export async function markNotificationRead(id: string): Promise<void> {
  await updateDoc(doc(getDb(), 'notifications', id), { read: true })
}
