/**
 * Helpers for the local emulators only. Every call targets 127.0.0.1 and the demo project.
 * Test accounts use the .test domain and a fixed password; they exist only inside the Auth emulator.
 */
export const PROJECT = 'demo-flatmate-bd'
export const AUTH = 'http://127.0.0.1:9099'
export const FIRESTORE = 'http://127.0.0.1:8080'
export const TEST_PASSWORD = 'e2e-pass-123'
export const OWNER = { email: 'owner@e2e.test', name: 'E2E Owner' }
export const STUDENT = { email: 'student@e2e.test', name: 'E2E Student' }
export const LISTING_ID = 'room-e2e'

async function json<T>(res: Response): Promise<T> {
  if (!res.ok)
    throw new Error(
      `Emulator request failed: ${res.status} ${await res.text()}`,
    )
  return (await res.json()) as T
}

export async function createAuthUser(
  email: string,
  displayName: string,
): Promise<string> {
  const res = await fetch(
    `${AUTH}/identitytoolkit.googleapis.com/v1/accounts:signUp?key=fake-api-key`,
    {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        email,
        password: TEST_PASSWORD,
        displayName,
        returnSecureToken: true,
      }),
    },
  )
  if (res.ok) return (await json<{ localId: string }>(res)).localId
  const failure = (await res.json()) as { error?: { message?: string } }
  if (failure.error?.message !== 'EMAIL_EXISTS')
    throw new Error(
      `Could not create E2E account ${email}: ${failure.error?.message ?? res.status}`,
    )
  const existing = await json<{ localId: string }>(
    await fetch(
      `${AUTH}/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=fake-api-key`,
      {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          email,
          password: TEST_PASSWORD,
          returnSecureToken: true,
        }),
      },
    ),
  )
  return existing.localId
}

const DOCUMENTS = `${FIRESTORE}/v1/projects/${PROJECT}/databases/(default)/documents`

async function deleteDoc(path: string): Promise<void> {
  const res = await fetch(`${DOCUMENTS}/${path}`, {
    method: 'DELETE',
    headers: { authorization: 'Bearer owner' },
  })
  if (!res.ok && res.status !== 404)
    throw new Error(`Could not remove E2E fixture ${path}: ${res.status}`)
}

async function queryPaths(
  collectionName: string,
  fieldPath: string,
  value: string,
): Promise<string[]> {
  const res = await fetch(`${DOCUMENTS}:runQuery`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      authorization: 'Bearer owner',
    },
    body: JSON.stringify({
      structuredQuery: {
        from: [{ collectionId: collectionName }],
        where: {
          fieldFilter: {
            field: { fieldPath },
            op: 'EQUAL',
            value: { stringValue: value },
          },
        },
      },
    }),
  })
  if (!res.ok)
    throw new Error(
      `Could not query E2E fixtures in ${collectionName}: ${res.status}`,
    )
  const rows = (await res.json()) as Array<{ document?: { name?: string } }>
  return rows.flatMap((row) => {
    const name = row.document?.name
    const marker = '/documents/'
    const index = name?.indexOf(marker) ?? -1
    return index < 0 ? [] : [name!.slice(index + marker.length)]
  })
}

/** Removes only the fixed E2E account/listing records and their child workflows. */
export async function clearE2EFixtures(
  ownerUid: string,
  studentUid: string,
): Promise<void> {
  const [threads, requests, ownerNotices, studentNotices] = await Promise.all([
    queryPaths('conversations', 'listingId', LISTING_ID),
    queryPaths('seatRequests', 'listingId', LISTING_ID),
    queryPaths('notifications', 'recipientUid', ownerUid),
    queryPaths('notifications', 'recipientUid', studentUid),
  ])
  for (const thread of threads) {
    const messagePaths = await fetch(`${DOCUMENTS}/${thread}/messages`, {
      headers: { authorization: 'Bearer owner' },
    })
    if (messagePaths.ok) {
      const payload = (await messagePaths.json()) as {
        documents?: Array<{ name?: string }>
      }
      for (const message of payload.documents ?? []) {
        const marker = '/documents/'
        const index = message.name?.indexOf(marker) ?? -1
        if (index >= 0)
          await deleteDoc(message.name!.slice(index + marker.length))
      }
    }
    await deleteDoc(thread)
  }
  for (const path of [...requests, ...ownerNotices, ...studentNotices])
    await deleteDoc(path)
  for (const path of [
    `listings/${LISTING_ID}`,
    'owner_properties/e2e-property',
    `client_users/${studentUid}`,
    `owner_users/${ownerUid}`,
    `matching_profiles/${studentUid}`,
    `matching_profiles/${ownerUid}`,
  ])
    await deleteDoc(path)
}

type Json = null | boolean | number | string | Json[] | { [k: string]: Json }

/** Converts plain JS to the Firestore REST value format. Dates become server timestamps. */
export function toFirestoreValue(v: unknown): Record<string, unknown> {
  if (v === null || v === undefined) return { nullValue: null }
  if (v instanceof Date) return { timestampValue: v.toISOString() }
  if (typeof v === 'string') return { stringValue: v }
  if (typeof v === 'boolean') return { booleanValue: v }
  if (typeof v === 'number')
    return Number.isInteger(v)
      ? { integerValue: String(v) }
      : { doubleValue: v }
  if (Array.isArray(v))
    return { arrayValue: { values: v.map(toFirestoreValue) } }
  return {
    mapValue: {
      fields: Object.fromEntries(
        Object.entries(v as Record<string, unknown>).map(([k, x]) => [
          k,
          toFirestoreValue(x),
        ]),
      ),
    },
  }
}

/** Writes a document as the emulator admin, bypassing rules. */
export async function seedDoc(
  path: string,
  data: Record<string, unknown>,
): Promise<void> {
  const fields = toFirestoreValue(data).mapValue as {
    fields: Record<string, unknown>
  }
  await json(
    await fetch(
      `${FIRESTORE}/v1/projects/${PROJECT}/databases/(default)/documents/${path}`,
      {
        method: 'PATCH',
        headers: {
          'content-type': 'application/json',
          authorization: 'Bearer owner',
        },
        body: JSON.stringify({ fields: fields.fields }),
      },
    ),
  )
}

/** Reads a document as the emulator admin. Returns the raw REST fields. */
export async function readDoc(
  path: string,
): Promise<Record<string, Record<string, unknown>>> {
  const body = await json<{ fields: Record<string, Record<string, unknown>> }>(
    await fetch(
      `${FIRESTORE}/v1/projects/${PROJECT}/databases/(default)/documents/${path}`,
      {
        headers: { authorization: 'Bearer owner' },
      },
    ),
  )
  return body.fields
}
