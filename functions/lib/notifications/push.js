import { getFirestore } from 'firebase-admin/firestore';
import { getMessaging } from 'firebase-admin/messaging';
import { staleTokens } from './logic.js';
/** A person can have a few browsers; more than this is not sent to. */
const MAX_TOKENS_PER_USER = 20;
/**
 * Sends the notification to every browser the recipient turned push on in, and forgets tokens FCM
 * reports as gone. Push is best effort: a failure here never stops the in-app notification.
 */
export async function sendPush(recipientUid, draft) {
    try {
        const snap = await getFirestore()
            .collection('pushTokens')
            .where('uid', '==', recipientUid)
            .limit(MAX_TOKENS_PER_USER)
            .get();
        if (snap.empty)
            return;
        const tokens = snap.docs.map((d) => d.id);
        const result = await getMessaging().sendEachForMulticast({
            tokens,
            notification: { title: draft.title, body: draft.body },
            data: { link: draft.link, kind: draft.kind },
        });
        const gone = staleTokens(tokens, result.responses.map((r) => r.error?.code));
        await Promise.all(gone.map((t) => getFirestore().collection('pushTokens').doc(t).delete()));
    }
    catch (e) {
        console.error('push send failed', e);
    }
}
