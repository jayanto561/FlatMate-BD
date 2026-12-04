import {
  collection,
  doc,
  onSnapshot,
  query,
  where,
  setDoc,
  serverTimestamp,
} from 'firebase/firestore'
import { getDb } from './db'
import { validateProperty } from './properties'
import type { OwnerProperty } from './properties'
export function watchProperties(
  uid: string,
  next: (properties: OwnerProperty[]) => void,
  fail: (e: Error) => void,
) {
  return onSnapshot(
    query(
      collection(getDb(), 'owner_properties'),
      where('ownerUid', '==', uid),
    ),
    (s) =>
      next(
        s.docs
          .map((d) => ({ ...d.data(), id: d.id }) as OwnerProperty)
          .sort((a, b) => a.name.localeCompare(b.name)),
      ),
    fail,
  )
}
export async function saveProperty(
  property: OwnerProperty,
  existing: OwnerProperty[],
) {
  validateProperty(property, existing)
  const ref = property.id
    ? doc(getDb(), 'owner_properties', property.id)
    : doc(collection(getDb(), 'owner_properties'))
  await setDoc(ref, {
    ...property,
    id: ref.id,
    name: property.name.trim(),
    address: property.address.trim(),
    updatedAt: serverTimestamp(),
  })
  return ref.id
}
