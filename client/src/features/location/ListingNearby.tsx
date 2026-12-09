import { useState } from 'react'
import {
  NearbyMap,
  commuteForStudent,
  haversineKm,
  nearbyUniversities,
  studentEligibility,
  useLiveLocation,
  watchUniversities,
  SEED_UNIVERSITIES,
  type MatchListing,
  type MatchProfile,
  type University,
} from '@shared'
import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'

/** Radius used for "near my university" and the listing's nearby list. */
export const NEAR_UNIVERSITY_KM = 5

/** True when a listing pin lies within the radius of a given university. */
export function isNearUniversity(
  listing: Pick<MatchListing, 'location'>,
  universityId: string | undefined,
  universities: readonly University[] = SEED_UNIVERSITIES,
) {
  const uni = universities.find((u) => u.id === universityId)
  if (!listing.location || !uni) return false
  return haversineKm(listing.location, uni) <= NEAR_UNIVERSITY_KM
}

export function useUniversities() {
  const [list, setList] = useState<University[]>([...SEED_UNIVERSITIES])
  useEffect(() => watchUniversities((l) => setList(l)), [])
  return list
}

/**
 * Map, nearby universities and (for students) commute estimates for one listing.
 * Live location stays in component state and is never saved.
 */
export function ListingNearby({
  listing,
  profile,
  apiKey,
  mapId,
}: {
  listing: MatchListing
  profile: MatchProfile | null
  apiKey: string
  mapId?: string
}) {
  const { t } = useTranslation()
  const universities = useUniversities()
  const [liveOn, setLiveOn] = useState(false)
  const live = useLiveLocation(liveOn)
  if (!listing.location) return null
  const nearby = nearbyUniversities(
    listing.location,
    NEAR_UNIVERSITY_KM,
    5,
    universities,
  )
  const eligibility = studentEligibility(profile ?? {})
  const commute =
    profile?.isStudent && profile.universityId
      ? commuteForStudent(listing.location, profile.universityId, universities)
      : null
  const myUni = universities.find((u) => u.id === profile?.universityId)

  return (
    <section aria-label={t('nearby.region')} className="listing-nearby">
      <h2>{t('nearby.title')}</h2>
      {apiKey ? (
        <NearbyMap
          apiKey={apiKey}
          mapId={mapId}
          listing={listing.location}
          universities={universities}
          radiusKm={NEAR_UNIVERSITY_KM}
          live={liveOn ? live.position : null}
          highlightUniversityId={profile?.universityId}
        />
      ) : (
        <p>{t('nearby.noKey')}</p>
      )}
      <div>
        <button
          type="button"
          onClick={() => setLiveOn((v) => !v)}
          aria-pressed={liveOn}
        >
          {liveOn ? t('nearby.hideLive') : t('nearby.showLive')}
        </button>
        {liveOn && live.status === 'denied' && (
          <p role="status">{t('nearby.denied')}</p>
        )}
        {liveOn && live.status === 'unavailable' && (
          <p role="status">{t('nearby.unsupported')}</p>
        )}
        {liveOn && live.status === 'requesting' && (
          <p role="status">{t('nearby.finding')}</p>
        )}
      </div>
      {commute && myUni ? (
        <p>
          {t('nearby.commute', {
            minutes: commute.transitMin,
            university: myUni.shortName,
            km: commute.km.toFixed(1),
          })}
        </p>
      ) : (
        !eligibility.eligible &&
        profile?.isStudent && <p>{t('nearby.chooseUniversity')}</p>
      )}
      {nearby.length > 0 ? (
        <ul>
          {nearby.map((n) => (
            <li key={n.university.id}>
              {t('nearby.university', {
                name: n.university.name,
                km: n.km.toFixed(1),
                walk: n.walkMin,
                transit: n.transitMin,
              })}
            </li>
          ))}
        </ul>
      ) : (
        <p>{t('nearby.none', { km: NEAR_UNIVERSITY_KM })}</p>
      )}
    </section>
  )
}
