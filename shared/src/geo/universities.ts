/**
 * Seed list of Dhaka-area universities, used as a fallback until the admin-editable Firestore
 * `universities` collection is populated.
 * Coordinates come from the English Wikipedia infobox (checked 2026-12-09), except MIST, which has
 * none there and uses the Mirpur Cantonment campus point from Wikimapia. AIUB is the Kuratoli
 * campus and Daffodil is the Ashulia campus, as on Wikipedia. Points are campus centres, so
 * distances are good to a few hundred metres, not exact.
 */

export interface University {
  id: string
  name: string
  shortName: string
  lat: number
  lng: number
  /** Optional, shown on the map and in admin tooling. */
  city?: string
  active?: boolean
}

export const SEED_UNIVERSITIES: readonly University[] = [
  {
    id: 'du',
    name: 'University of Dhaka',
    shortName: 'DU',
    lat: 23.7331,
    lng: 90.3911,
    city: 'Dhaka',
  },
  {
    id: 'buet',
    name: 'Bangladesh University of Engineering and Technology',
    shortName: 'BUET',
    lat: 23.7267,
    lng: 90.3925,
    city: 'Dhaka',
  },
  {
    id: 'ju',
    name: 'Jahangirnagar University',
    shortName: 'JU',
    lat: 23.8824,
    lng: 90.2671,
    city: 'Savar',
  },
  {
    id: 'jnu',
    name: 'Jagannath University',
    shortName: 'JnU',
    lat: 23.7103,
    lng: 90.4111,
    city: 'Dhaka',
  },
  {
    id: 'mist',
    name: 'Military Institute of Science and Technology',
    shortName: 'MIST',
    lat: 23.8381,
    lng: 90.3592,
    city: 'Dhaka',
  },
  {
    id: 'nsu',
    name: 'North South University',
    shortName: 'NSU',
    lat: 23.8152,
    lng: 90.4257,
    city: 'Dhaka',
  },
  {
    id: 'iub',
    name: 'Independent University, Bangladesh',
    shortName: 'IUB',
    lat: 23.8156,
    lng: 90.4276,
    city: 'Dhaka',
  },
  {
    id: 'brac',
    name: 'BRAC University',
    shortName: 'BRAC',
    lat: 23.7725,
    lng: 90.4254,
    city: 'Dhaka',
  },
  {
    id: 'aiub',
    name: 'American International University-Bangladesh',
    shortName: 'AIUB',
    lat: 23.8221,
    lng: 90.4274,
    city: 'Dhaka',
  },
  {
    id: 'ewu',
    name: 'East West University',
    shortName: 'EWU',
    lat: 23.7687,
    lng: 90.4256,
    city: 'Dhaka',
  },
  {
    id: 'uiu',
    name: 'United International University',
    shortName: 'UIU',
    lat: 23.798,
    lng: 90.4498,
    city: 'Dhaka',
  },
  {
    id: 'aust',
    name: 'Ahsanullah University of Science and Technology',
    shortName: 'AUST',
    lat: 23.7636,
    lng: 90.4069,
    city: 'Dhaka',
  },
  {
    id: 'diu',
    name: 'Daffodil International University',
    shortName: 'DIU',
    lat: 23.8786,
    lng: 90.3214,
    city: 'Ashulia',
  },
]

/** Normalises a Firestore `universities` document into the shape the app uses. */
export function normaliseUniversity(
  id: string,
  data: Record<string, unknown>,
): University | null {
  const lat = Number(data.lat)
  const lng = Number(data.lng)
  const name = typeof data.name === 'string' ? data.name.trim() : ''
  if (!name || !Number.isFinite(lat) || !Number.isFinite(lng)) return null
  return {
    id,
    name,
    shortName:
      typeof data.shortName === 'string' && data.shortName.trim()
        ? data.shortName.trim()
        : name.slice(0, 6),
    lat,
    lng,
    city: typeof data.city === 'string' ? data.city : undefined,
    active: data.active !== false,
  }
}
