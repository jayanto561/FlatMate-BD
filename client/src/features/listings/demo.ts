import { emptyMatchListing, emptyHabits, emptyPreferences } from '@shared'
import type { MatchListing } from '@shared'
import { initialListings } from './data'
/** Explicitly fictional fixtures. Never written to the live database. */
export const demoMatchingListings: MatchListing[] = initialListings.map(
  (l, i) => ({
    ...emptyMatchListing(),
    ...l,
    id: `demo-${l.id}`,
    authorUid: 'fictional',
    authorName: l.author,
    authorRole: l.role,
    capacity: l.seats,
    utilities: 500 + (i % 3) * 250,
    deposit: l.rent,
    availableFrom: '2026-01-01',
    availableUntil: '',
    meal: i % 2 ? 'Included' : 'Self catering',
    gas: i % 2 ? 'Line' : 'Cylinder',
    habits: {
      ...emptyHabits(),
      smoking: i % 3 ? 'No' : 'Outside only',
      sleep: ['Early', 'Normal', 'Night'][i % 3],
      cleanliness: (i % 5) + 1,
      guests: (i % 5) + 1,
      noise: ((i + 2) % 5) + 1,
    },
    preferences: {
      ...emptyPreferences(),
      smoking: l.type === 'Room for rent' ? '' : 'No',
    },
  }),
)
