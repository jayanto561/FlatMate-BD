import { initializeApp } from 'firebase-admin/app'
import { FieldValue, getFirestore } from 'firebase-admin/firestore'
import { HttpsError, onCall } from 'firebase-functions/v2/https'
import { defineSecret } from 'firebase-functions/params'
import { InputError, DAILY_AI_QUOTA } from './ai/guard.ts'
import { TASKS, type AiTask } from './ai/prompts.ts'
import { nextQuota, quotaDocId, utcDayKey } from './ai/quota.ts'
import { dataForTask, runTask, type TaskPayload } from './ai/tasks.ts'
import {
  applySeatDecision,
  SeatError,
  type OwnerDecision,
  type SeatStatus,
} from './seats/logic.ts'
import { createReport, openIdentityReview } from './moderation/callables.ts'
import {
  placeSeatRequest,
  postMessage,
  startThread,
} from './messaging/callables.ts'
import { notificationFor } from './notifications/logic.ts'
import { writeNotification } from './notifications/write.ts'

initializeApp()

/** Set once with: firebase functions:secrets:set ANTHROPIC_API_KEY */
const ANTHROPIC_API_KEY = defineSecret('ANTHROPIC_API_KEY')

export const ai = onCall(
  {
    region: 'asia-southeast1',
    secrets: [ANTHROPIC_API_KEY],
    enforceAppCheck: process.env.ENFORCE_APP_CHECK === 'true',
    timeoutSeconds: 60,
    memory: '256MiB',
    maxInstances: 10,
  },
  async (request) => {
    if (!request.auth)
      throw new HttpsError('unauthenticated', 'Sign in to use AI features.')
    const task = request.data?.task as AiTask | undefined
    if (!task || !(TASKS as readonly string[]).includes(task))
      throw new HttpsError('invalid-argument', 'Unknown AI task.')
    // scamCheck is advisory for administrators only.
    if (task === 'scamCheck' && request.auth.token.admin !== true)
      throw new HttpsError(
        'permission-denied',
        'Only administrators can run this check.',
      )

    // Validate input before spending quota.
    let data: string
    try {
      data = dataForTask(task, (request.data?.payload ?? {}) as TaskPayload)
    } catch (e) {
      if (e instanceof InputError)
        throw new HttpsError('invalid-argument', e.message)
      throw e
    }

    const db = getFirestore()
    const quotaRef = db.collection('aiUsage').doc(quotaDocId(request.auth.uid))
    await db.runTransaction(async (tx) => {
      const snap = await tx.get(quotaRef)
      const decision = nextQuota(
        snap.get('count') as number | undefined,
        DAILY_AI_QUOTA,
      )
      if (!decision.allowed)
        throw new HttpsError(
          'resource-exhausted',
          `You have used today's ${DAILY_AI_QUOTA} AI requests. Try again tomorrow (UTC).`,
        )
      tx.set(
        quotaRef,
        {
          uid: request.auth!.uid,
          date: utcDayKey(),
          count: decision.next,
          updatedAt: FieldValue.serverTimestamp(),
        },
        { merge: true },
      )
    })

    try {
      return await runTask(task, data, ANTHROPIC_API_KEY.value())
    } catch (e) {
      console.error('ai task failed', task, e instanceof Error ? e.message : e)
      throw new HttpsError(
        'internal',
        'The AI service could not complete this request.',
      )
    }
  },
)

const OWNER_DECISIONS: readonly OwnerDecision[] = [
  'accepted',
  'declined',
  'released',
]

/**
 * Owner accept, decline or release of a seat request. Runs as one transaction so the
 * seat count and the request status cannot drift apart. Admin SDK, so rules do not apply here.
 */
export const seatDecision = onCall(
  { region: 'asia-southeast1', timeoutSeconds: 30 },
  async (request) => {
    if (!request.auth) throw new HttpsError('unauthenticated', 'Sign in first.')
    const requestId = request.data?.requestId
    const decision = request.data?.decision as OwnerDecision | undefined
    if (typeof requestId !== 'string' || !/^[\w-]{1,200}$/.test(requestId))
      throw new HttpsError('invalid-argument', 'Unknown seat request.')
    if (!decision || !OWNER_DECISIONS.includes(decision))
      throw new HttpsError('invalid-argument', 'Unknown decision.')

    const db = getFirestore()
    const reqRef = db.collection('seatRequests').doc(requestId)
    let status: SeatStatus = 'pending'
    let decisionRequester: { uid: string; listingTitle: string } | undefined
    try {
      await db.runTransaction(async (tx) => {
        const reqSnap = await tx.get(reqRef)
        if (!reqSnap.exists)
          throw new HttpsError('not-found', 'Seat request not found.')
        const r = reqSnap.data() as {
          ownerUid: string
          listingId: string
          requesterUid: string
          listingTitle?: string
          status: SeatStatus
          seats: number
        }
        if (r.ownerUid !== request.auth!.uid)
          throw new HttpsError(
            'permission-denied',
            'Only the poster can decide this.',
          )
        const listingRef = db.collection('listings').doc(r.listingId)
        const listingSnap = await tx.get(listingRef)
        if (!listingSnap.exists)
          throw new HttpsError('not-found', 'Listing not found.')
        const l = listingSnap.data() as {
          authorUid: string
          status: string
          rentalKind?: string
          seats: number
          capacity: number
          occupancyStatus?: string
        }
        if (l.authorUid !== request.auth!.uid)
          throw new HttpsError(
            'permission-denied',
            'Only the poster can decide this.',
          )

        const outcome = applySeatDecision(
          { status: r.status, seats: r.seats },
          {
            status: l.status,
            rentalKind: l.rentalKind ?? 'room',
            seats: l.seats,
            capacity: l.capacity,
            occupancyStatus: l.occupancyStatus,
          },
          decision,
        )
        status = outcome.status
        decisionRequester = {
          uid: r.requesterUid,
          listingTitle: r.listingTitle ?? '',
        }
        tx.update(reqRef, {
          status: outcome.status,
          updatedAt: FieldValue.serverTimestamp(),
        })
        if (outcome.listing) {
          const patch: Record<string, unknown> = {
            seats: outcome.listing.seats,
            updatedAt: FieldValue.serverTimestamp(),
          }
          if (outcome.listing.occupancyStatus !== undefined)
            patch.occupancyStatus = outcome.listing.occupancyStatus
          tx.update(listingRef, patch)
        }
      })
    } catch (e) {
      if (e instanceof SeatError) throw new HttpsError(e.code, e.message)
      throw e
    }
    if (decisionRequester) {
      await writeNotification(
        decisionRequester.uid,
        notificationFor('seat-decision', {
          listingTitle: decisionRequester.listingTitle,
          decision,
        }),
      )
    }
    return { status }
  },
)

/** App Check is enforced only when ENFORCE_APP_CHECK=true, so the apps can roll out the reCAPTCHA key first. */
const enforceAppCheck = process.env.ENFORCE_APP_CHECK === 'true'

export const submitReport = onCall(
  { region: 'asia-southeast1', enforceAppCheck },
  async (request) => {
    if (!request.auth)
      throw new HttpsError('unauthenticated', 'Sign in to report.')
    return createReport(request.auth.uid, request.data ?? {})
  },
)

export const sendMessage = onCall(
  { region: 'asia-southeast1', enforceAppCheck },
  async (request) => {
    if (!request.auth)
      throw new HttpsError('unauthenticated', 'Sign in to message.')
    return postMessage(request.auth.uid, request.data ?? {})
  },
)

export const startConversation = onCall(
  { region: 'asia-southeast1', enforceAppCheck },
  async (request) => {
    if (!request.auth)
      throw new HttpsError('unauthenticated', 'Sign in to message.')
    return startThread(request.auth.uid, request.data ?? {})
  },
)

export const requestSeat = onCall(
  { region: 'asia-southeast1', enforceAppCheck },
  async (request) => {
    if (!request.auth)
      throw new HttpsError('unauthenticated', 'Sign in to request a seat.')
    return placeSeatRequest(request.auth.uid, request.data ?? {})
  },
)

export const submitIdentity = onCall(
  { region: 'asia-southeast1', enforceAppCheck },
  async (request) => {
    if (!request.auth) throw new HttpsError('unauthenticated', 'Sign in first.')
    return openIdentityReview(request.auth.uid, request.data?.storagePath)
  },
)

export {
  notifyOnMessage,
  notifyOnSeatRequest,
} from './notifications/triggers.ts'
