import {
  LISTING_ID,
  OWNER,
  STUDENT,
  clearE2EFixtures,
  createAuthUser,
  seedDoc,
} from './emulator'

const CALLABLE_PREFLIGHT =
  'http://127.0.0.1:5001/demo-flatmate-bd/asia-southeast1/seatDecision'

/** Waits until the Functions emulator answers CORS preflight for the apps (Auth being up is not enough). */
async function waitForFunctions(): Promise<void> {
  for (let i = 0; i < 90; i++) {
    try {
      const res = await fetch(CALLABLE_PREFLIGHT, {
        method: 'OPTIONS',
        headers: {
          Origin: 'http://localhost:5174',
          'Access-Control-Request-Method': 'POST',
        },
      })
      if (res.status === 204) return
    } catch {
      // not listening yet
    }
    await new Promise((r) => setTimeout(r, 1000))
  }
  throw new Error('Functions emulator did not become ready.')
}

/** Global setup: fresh Firestore, two test accounts, and one approved room owned by the test owner. */
export default async function seed(): Promise<void> {
  await waitForFunctions()
  const ownerUid = await createAuthUser(OWNER.email, OWNER.name)
  const studentUid = await createAuthUser(STUDENT.email, STUDENT.name)
  await clearE2EFixtures(ownerUid, studentUid)
  const now = new Date()
  await seedDoc(`listings/${LISTING_ID}`, {
    id: LISTING_ID,
    matchingVersion: 1,
    title: 'Bright room near the bus stop',
    area: 'Dhanmondi, Dhaka',
    rent: 6000,
    utilities: null,
    deposit: 6000,
    rentBasis: 'seat',
    rentalKind: 'room',
    apartment: null,
    smokingRequirement: 'any',
    propertyId: 'e2e-property',
    unitName: 'Room 1',
    occupancyStatus: '',
    needsCompletion: false,
    allowedTenantTypes: [],
    capacity: 2,
    seats: 2,
    availableFrom: '',
    availableUntil: '',
    tenantType: '',
    gender: '',
    type: 'Room for rent',
    authorUid: ownerUid,
    authorName: OWNER.name,
    authorRole: 'Owner',
    description: 'A quiet room with a window. Shared kitchen.',
    amenities: [],
    meal: '',
    gas: '',
    habits: { smoking: '', sleep: '', cleanliness: 0, guests: 0, noise: 0 },
    preferences: {
      smoking: '',
      sleep: '',
      cleanliness: 0,
      guests: 0,
      noise: 0,
      meal: '',
      gas: '',
      amenities: [],
      essential: [],
    },
    status: 'approved',
    rejectionReason: '',
    updatedAt: now,
  })
}
