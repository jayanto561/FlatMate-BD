import type { OwnerProperty } from './properties'
import { normalizedName } from './properties'
import { useEffect, useRef, useState } from 'react'
import { SEED_UNIVERSITIES, type University } from './geo/universities'
import { watchUniversities } from './geo/universityStore'
import { suggestUniversitiesForListing } from './geo/studentRecommend'
import { LocationPicker } from './maps/LocationPicker'
import { NearbyMap } from './maps/NearbyMap'
import { PhotoUploader } from './media/PhotoUploader'
import { findCrossOwnerDuplicates } from './media/photoHash'
import { newListingId } from './matching-store'
import { rentAudiences, type RentAudience } from './matching'
import {
  aiListingDescription,
  aiParsePreferences,
  aiScamCheck,
  type SuggestedPreferences,
} from './ai/client'
import type {
  Habits,
  Preferences,
  MatchListing,
  MatchProfile,
  ApartmentDetails,
  SmokingRequirement,
} from './matching'
import {
  emptyMatchListing,
  emptyMatchProfile,
  changeRentalKind,
  emptyApartmentDetails,
  apartmentSummary,
  smokingRequirements,
  smokingRequirementLabel,
} from './matching'
import {
  saveMatchProfile,
  deleteMatchProfile,
  watchMatchProfile,
  watchMatchListings,
  saveMatchListing,
  reviewMatchListing,
} from './matching-store'
import {
  MATCHING_LABELS_EN,
  type MatchingLabels,
  type MatchingEssentialKey,
} from './matchingLabels'
import './matching.css'
const facilities = [
  'Wi-Fi',
  'Furnished',
  'Lift',
  'Generator',
  'Garage',
  'Shared kitchen',
  'Utensils',
]
const choices: Record<string, string[]> = {
  smoking: ['No', 'Outside only', 'Yes'],
  sleep: ['Early', 'Normal', 'Night'],
  meal: ['Included', 'Self catering'],
  gas: ['Cylinder', 'Line', 'None'],
}
/** Display text for a stored option value; unknown values are shown as stored. */
const optionText = (labels: MatchingLabels, value: string) =>
  (labels.options.text as Record<string, string>)[value] ?? value
const shown = (map: Record<string, string>, value: string) =>
  map[value] ?? value
function Select({
  label,
  value,
  options,
  change,
  labels,
}: {
  label: string
  value: string
  options: string[]
  change: (v: string) => void
  labels: MatchingLabels
}) {
  return (
    <label>
      {label}
      <select value={value} onChange={(e) => change(e.target.value)}>
        <option value="">{labels.options.noPreference}</option>
        {options.map((o) => (
          <option key={o} value={o}>
            {optionText(labels, o)}
          </option>
        ))}
      </select>
    </label>
  )
}
function HabitsForm({
  value,
  change,
  preferences = false,
  personal = false,
  labels,
}: {
  value: Habits
  change: (v: Habits) => void
  preferences?: boolean
  personal?: boolean
  labels: MatchingLabels
}) {
  return (
    <div className="matching-grid">
      {['smoking', 'sleep'].map((k) => (
        <Select
          labels={labels}
          key={k}
          label={
            k === 'smoking'
              ? preferences
                ? labels.habits.acceptedSmoking
                : personal
                  ? labels.habits.yourSmoking
                  : labels.habits.householdSmoking
              : preferences
                ? labels.habits.preferredSleep
                : labels.habits.usualSleep
          }
          value={String(value[k as keyof Habits])}
          options={choices[k]}
          change={(v) => change({ ...value, [k]: v })}
        />
      ))}
      {(['cleanliness', 'guests', 'noise'] as const).map((k) => (
        <label key={k}>
          {k === 'cleanliness'
            ? labels.habits.cleanliness
            : k === 'guests'
              ? labels.habits.guests
              : labels.habits.noise}
          <select
            value={value[k]}
            onChange={(e) => change({ ...value, [k]: Number(e.target.value) })}
          >
            <option value={0}>{labels.options.noPreference}</option>
            {[1, 2, 3, 4, 5].map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </label>
      ))}
    </div>
  )
}
function Facilities({
  value,
  change,
  labels,
}: {
  value: string[]
  change: (v: string[]) => void
  labels: MatchingLabels
}) {
  return (
    <div className="matching-checks">
      {facilities.map((f) => (
        <label key={f}>
          <input
            type="checkbox"
            checked={value.includes(f)}
            onChange={(e) =>
              change(
                e.target.checked ? [...value, f] : value.filter((v) => v !== f),
              )
            }
          />
          {optionText(labels, f)}
        </label>
      ))}
    </div>
  )
}
function PreferencesForm({
  value,
  change,
  household = false,
  labels,
}: {
  value: Preferences
  change: (v: Preferences) => void
  household?: boolean
  labels: MatchingLabels
}) {
  const keys = household
    ? ['smoking', 'sleep', 'cleanliness', 'guests', 'noise']
    : [
        'smoking',
        'sleep',
        'cleanliness',
        'guests',
        'noise',
        'meal',
        'gas',
        'amenities',
      ]
  return (
    <fieldset>
      <legend>
        {household
          ? labels.preferences.householdLegend
          : labels.preferences.ownLegend}
      </legend>
      <HabitsForm
        labels={labels}
        value={value}
        preferences
        change={(v) => change({ ...value, ...v })}
      />
      {!household && (
        <>
          <div className="matching-grid">
            {['meal', 'gas'].map((k) => (
              <Select
                labels={labels}
                key={k}
                label={
                  k === 'meal'
                    ? labels.preferences.meal
                    : labels.preferences.gas
                }
                value={String(value[k as 'meal' | 'gas'])}
                options={choices[k]}
                change={(v) => change({ ...value, [k]: v })}
              />
            ))}
          </div>
          <p>{labels.preferences.preferredFacilities}</p>
          <Facilities
            labels={labels}
            value={value.amenities}
            change={(v) => change({ ...value, amenities: v })}
          />
        </>
      )}
      <p>{labels.preferences.essentialNote}</p>
      <div className="matching-checks">
        {keys.map((k) => (
          <label key={k}>
            <input
              type="checkbox"
              checked={value.essential.includes(k)}
              disabled={
                k === 'amenities'
                  ? !value.amenities.length
                  : !value[k as keyof Habits | 'meal' | 'gas']
              }
              onChange={(e) =>
                change({
                  ...value,
                  essential: e.target.checked
                    ? [...value.essential, k]
                    : value.essential.filter((v) => v !== k),
                })
              }
            />
            {labels.preferences.essential(k as MatchingEssentialKey)}
          </label>
        ))}
      </div>
    </fieldset>
  )
}
export function MatchingProfile({
  uid,
  labels = MATCHING_LABELS_EN,
}: {
  uid: string
  labels?: MatchingLabels
}) {
  const [profile, setProfile] = useState<MatchProfile>(emptyMatchProfile)
  const [loading, setLoading] = useState(true),
    [busy, setBusy] = useState(false),
    [message, setMessage] = useState(''),
    [universities, setUniversities] = useState<University[]>([
      ...SEED_UNIVERSITIES,
    ]),
    [aiText, setAiText] = useState(''),
    [aiBusy, setAiBusy] = useState(false),
    [aiError, setAiError] = useState(''),
    [aiNotes, setAiNotes] = useState<string[]>([])
  useEffect(
    () =>
      watchMatchProfile(
        uid,
        (p) => {
          setProfile(p ?? emptyMatchProfile())
          setLoading(false)
        },
        (e) => {
          setMessage(e.message)
          setLoading(false)
        },
      ),
    [uid],
  )
  useEffect(() => watchUniversities((list) => setUniversities(list)), [])
  if (loading) return <p role="status">{labels.profile.loading}</p>
  async function suggestFromText() {
    setAiBusy(true)
    setAiError('')
    try {
      const result = await aiParsePreferences(aiText)
      const s: SuggestedPreferences = result.suggested
      setProfile((p) => ({
        ...p,
        area: s.area ?? p.area,
        minBudget: s.minBudget ?? p.minBudget,
        maxBudget: s.maxBudget ?? p.maxBudget,
        moveIn: s.moveIn ?? p.moveIn,
        occupation: s.occupation ?? p.occupation,
        isStudent: s.isStudent ?? p.isStudent,
        habits: {
          ...p.habits,
          smoking: s.smoking ?? p.habits.smoking,
          cleanliness: s.cleanliness ?? p.habits.cleanliness,
          guests: s.guests ?? p.habits.guests,
          noise: s.noise ?? p.habits.noise,
        },
      }))
      setAiNotes(result.notes)
    } catch (e) {
      setAiError(
        e instanceof Error ? e.message : labels.profile.suggestionFailed,
      )
    } finally {
      setAiBusy(false)
    }
  }
  const field = (
    key: 'area' | 'minBudget' | 'maxBudget' | 'moveIn',
    label: string,
    type: string,
  ) => (
    <label>
      {label}
      <input
        required={key === 'area' || key === 'maxBudget'}
        type={type}
        min={type === 'number' ? 0 : undefined}
        max={type === 'number' ? 1000000 : undefined}
        placeholder={key === 'minBudget' ? '0' : undefined}
        value={key === 'minBudget' && profile.minBudget === 0 ? '' : profile[key]}
        onChange={(e) =>
          setProfile({
            ...profile,
            [key]: type === 'number' ? Number(e.target.value) : e.target.value,
          })
        }
      />
    </label>
  )
  return (
    <section className="matching-panel">
      <h1>{labels.profile.heading}</h1>
      <p>{labels.profile.intro}</p>
      <details className="ai-suggest">
        <summary>{labels.profile.aiSummary}</summary>
        <label>
          {labels.profile.aiYourWords}
          <textarea
            rows={3}
            maxLength={6000}
            value={aiText}
            onChange={(e) => setAiText(e.target.value)}
            placeholder={labels.profile.aiPlaceholder}
          />
        </label>
        <button
          type="button"
          onClick={() => void suggestFromText()}
          disabled={aiBusy || !aiText.trim()}
        >
          {aiBusy ? labels.profile.aiSuggesting : labels.profile.aiSuggest}
        </button>
        <p>{labels.profile.aiNote}</p>
        {aiNotes.length > 0 && (
          <ul>
            {aiNotes.map((n) => (
              <li key={n}>{n}</li>
            ))}
          </ul>
        )}
        {aiError && <p role="alert">{aiError}</p>}
      </details>
      <form
        onSubmit={async (e) => {
          e.preventDefault()
          setBusy(true)
          setMessage('')
          try {
            await saveMatchProfile(uid, profile)
            setMessage(labels.profile.saved)
          } catch (e) {
            setMessage(
              e instanceof Error ? e.message : labels.profile.saveFailed,
            )
          } finally {
            setBusy(false)
          }
        }}
      >
        <fieldset disabled={busy}>
          <legend>{labels.profile.roomRequirements}</legend>
          <div className="matching-grid">
            {field('area', labels.profile.area, 'text')}
            {field('minBudget', labels.profile.minBudget, 'number')}
            {field('maxBudget', labels.profile.maxBudget, 'number')}
            {field('moveIn', labels.profile.moveIn, 'date')}
            <Select
              labels={labels}
              label={labels.profile.tenantType}
              value={profile.occupation}
              options={['Student', 'Job holder', 'Family', 'Other']}
              change={(v) => setProfile({ ...profile, occupation: v })}
            />
            <Select
              labels={labels}
              label={labels.profile.gender}
              value={profile.gender}
              options={['Male', 'Female', 'Other']}
              change={(v) => setProfile({ ...profile, gender: v })}
            />
          </div>
          <label className="checkbox-row">
            <input
              type="checkbox"
              checked={profile.isStudent === true}
              onChange={(e) =>
                setProfile({
                  ...profile,
                  isStudent: e.target.checked,
                  universityId: e.target.checked
                    ? (profile.universityId ?? '')
                    : '',
                })
              }
            />
            {labels.profile.isStudent}
          </label>
          {profile.isStudent && (
            <label>
              {labels.profile.university}
              <select
                value={profile.universityId ?? ''}
                onChange={(e) =>
                  setProfile({ ...profile, universityId: e.target.value })
                }
              >
                <option value="">{labels.profile.chooseUniversity}</option>
                {universities.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name}
                  </option>
                ))}
              </select>
            </label>
          )}
        </fieldset>
        <fieldset disabled={busy}>
          <legend>{labels.profile.livingHabits}</legend>
          <HabitsForm
            labels={labels}
            personal
            value={profile.habits}
            change={(v) => setProfile({ ...profile, habits: v })}
          />
        </fieldset>
        <fieldset disabled={busy}>
          <PreferencesForm
            labels={labels}
            value={profile.preferences}
            change={(v) => setProfile({ ...profile, preferences: v })}
          />
        </fieldset>
        <button className="button primary" disabled={busy}>
          {labels.profile.save}
        </button>{' '}
        <button
          className="secondary"
          type="button"
          disabled={busy}
          onClick={async () => {
            setBusy(true)
            try {
              await deleteMatchProfile(uid)
              setProfile(emptyMatchProfile())
              setMessage(labels.profile.cleared)
            } catch (e) {
              setMessage(String(e))
            } finally {
              setBusy(false)
            }
          }}
        >
          {labels.profile.clear}
        </button>
      </form>
      <p role="status">{message}</p>
    </section>
  )
}
function ApartmentFields({
  value,
  change,
  labels,
}: {
  value: ApartmentDetails
  change: (value: ApartmentDetails) => void
  labels: MatchingLabels
}) {
  const fields: {
    key: keyof Omit<ApartmentDetails, 'livingRoom' | 'diningRoom'>
    label: string
    min: number
    max: number
  }[] = [
    {
      key: 'rooms',
      label: labels.apartment.rooms,
      min: 1,
      max: 50,
    },
    {
      key: 'bedrooms',
      label: labels.apartment.bedrooms,
      min: 0,
      max: value.rooms ?? 50,
    },
    { key: 'bathrooms', label: labels.apartment.bathrooms, min: 1, max: 50 },
    { key: 'balconies', label: labels.apartment.balconies, min: 0, max: 50 },
    { key: 'kitchens', label: labels.apartment.kitchens, min: 1, max: 10 },
    {
      key: 'floor',
      label: labels.apartment.floor,
      min: 0,
      max: 200,
    },
    {
      key: 'areaSqft',
      label: labels.apartment.areaSqft,
      min: 100,
      max: 100000,
    },
  ]
  return (
    <fieldset className="apartment-fields">
      <legend>{labels.apartment.legend}</legend>
      <div className="matching-grid">
        {fields.map((f) => (
          <label key={f.key}>
            {f.label}
            <input
              type="number"
              min={f.min}
              max={f.max}
              step={1}
              value={value[f.key] ?? ''}
              onChange={(e) =>
                change({
                  ...value,
                  [f.key]:
                    e.target.value === '' ? null : Number(e.target.value),
                })
              }
            />
          </label>
        ))}
      </div>
      <div className="matching-checks">
        {(['livingRoom', 'diningRoom'] as const).map((key) => (
          <label key={key}>
            {key === 'livingRoom'
              ? labels.apartment.livingRoom
              : labels.apartment.diningRoom}
            <select
              value={value[key] == null ? '' : String(value[key])}
              onChange={(e) =>
                change({
                  ...value,
                  [key]:
                    e.target.value === '' ? null : e.target.value === 'true',
                })
              }
            >
              <option value="">{labels.apartment.notProvidedSelect}</option>
              <option value="true">{labels.options.yes}</option>
              <option value="false">{labels.options.no}</option>
            </select>
          </label>
        ))}
      </div>
    </fieldset>
  )
}
export function ListingPublisher({
  uid,
  name,
  owner = false,
  properties = [],
  propertyId = '',
  mapsApiKey = '',
  mapId,
  labels = MATCHING_LABELS_EN,
}: {
  uid: string
  name: string
  owner?: boolean
  properties?: OwnerProperty[]
  propertyId?: string
  mapsApiKey?: string
  mapId?: string
  labels?: MatchingLabels
}) {
  const [listings, setListings] = useState<MatchListing[]>([])
  const fresh = (): MatchListing => ({
    ...emptyMatchListing(),
    id: '',
    authorUid: uid,
    authorName: name,
    authorRole: owner ? ('Owner' as const) : ('Student' as const),
    type: owner ? 'Room for rent' : 'Roommate needed',
    ...(owner
      ? { propertyId, unitName: '', occupancyStatus: 'available' as const }
      : {}),
  })
  // Photo folders need an id before the first save; reuse it so uploads land in one folder.
  const pendingIdRef = useRef('')
  const photoListingId = () => {
    if (draft.id) return draft.id
    pendingIdRef.current ||= newListingId()
    return pendingIdRef.current
  }
  const [draft, setDraft] = useState<MatchListing>(fresh),
    [depositText, setDepositText] = useState(() => String(draft.deposit)),
    [busy, setBusy] = useState(false),
    [message, setMessage] = useState(''),
    [universities, setUniversities] = useState<University[]>([
      ...SEED_UNIVERSITIES,
    ])
  useEffect(() => watchUniversities((list) => setUniversities(list)), [])
  const nearby = draft.location
    ? suggestUniversitiesForListing(draft.location, 5, 5, universities)
    : []
  useEffect(
    () =>
      watchMatchListings('owner', uid, setListings, (e) =>
        setMessage(e.message),
      ),
    [uid],
  )
  const isApartment = draft.rentalKind === 'apartment'
  const scopedListings = propertyId
    ? listings.filter((l) => l.propertyId === propertyId)
    : listings
  function field(
    key:
      | 'title'
      | 'area'
      | 'description'
      | 'rent'
      | 'utilities'
      | 'deposit'
      | 'capacity'
      | 'seats'
      | 'availableFrom'
      | 'availableUntil',
    label: string,
    type = 'text',
  ) {
    return (
      <label>
        {label}
        <input
          type={type}
          required={
            ![
              'availableUntil',
              'availableFrom',
              'utilities',
              'deposit',
            ].includes(key)
          }
          min={
            type === 'number'
              ? key === 'rent' || key === 'capacity'
                ? 1
                : 0
              : undefined
          }
          max={
            type === 'number'
              ? key === 'capacity' || key === 'seats'
                ? 50
                : 1000000
              : undefined
          }
          maxLength={key === 'description' ? 2000 : 120}
          value={key === 'deposit' ? depositText : (draft[key] ?? '')}
          onFocus={
            key === 'deposit'
              ? (e) => {
                  if (depositText === '0') e.currentTarget.select()
                }
              : undefined
          }
          onChange={(e) => {
            if (key === 'deposit') {
              const raw = e.target.value
              if (raw === '') {
                setDepositText('')
                setDraft({ ...draft, deposit: 0 })
                return
              }
              const normalized = raw.replace(/^0+(?=\d)/, '')
              setDepositText(normalized)
              setDraft({ ...draft, deposit: Number(normalized) })
              return
            }
            setDraft({
              ...draft,
              [key]:
                type === 'number'
                  ? key === 'utilities' && e.target.value === ''
                    ? null
                    : Number(e.target.value)
                  : e.target.value,
              ...(owner && key === 'seats'
                ? {
                    occupancyStatus:
                      Number(e.target.value) > 0
                        ? ('available' as const)
                        : draft.occupancyStatus === 'rented'
                          ? ('rented' as const)
                          : ('unavailable' as const),
                  }
                : {}),
            })
          }}
        />
      </label>
    )
  }
  return (
    <section className="matching-panel">
      <h2>
        {draft.id
          ? labels.listing.editHeading
          : owner
            ? labels.listing.publishOwnerHeading
            : labels.listing.publishHeading}
      </h2>
      <p>{labels.listing.intro}</p>
      {draft.needsCompletion && (
        <p className="notice">{labels.listing.needsCompletionNotice}</p>
      )}
      <form
        onSubmit={async (e) => {
          e.preventDefault()
          setBusy(true)
          setMessage('')
          try {
            if (
              owner &&
              !properties.some(
                (p) => p.id === draft.propertyId && p.ownerUid === uid,
              )
            )
              throw new Error(labels.listing.chooseProperty)
            if (
              owner &&
              listings.some(
                (l) =>
                  l.id !== draft.id &&
                  l.propertyId === draft.propertyId &&
                  l.unitName &&
                  normalizedName(l.unitName) ===
                    normalizedName(draft.unitName ?? ''),
              )
            )
              throw new Error(labels.listing.duplicateUnit)
            // nearbyUniversities is saved automatically from the pin; AI never sets it.
            await saveMatchListing({
              ...draft,
              id: draft.id || pendingIdRef.current,
              location: draft.location ?? null,
              rentAudience: draft.rentAudience ?? 'anyone',
              nearbyUniversities: nearby.map((n) => n.university.id),
            })
            pendingIdRef.current = ''
            setDraft(fresh())
            setDepositText('0')
            setMessage(labels.listing.saved)
          } catch (e) {
            setMessage(
              e instanceof Error ? e.message : labels.listing.publishFailed,
            )
          } finally {
            setBusy(false)
          }
        }}
      >
        <fieldset disabled={busy}>
          <legend>
            {isApartment
              ? labels.listing.apartmentDetails
              : labels.listing.roomDetails}
          </legend>
          {owner && (
            <div className="matching-grid">
              <label>
                {labels.listing.property}
                <select
                  required
                  value={draft.propertyId ?? ''}
                  onChange={(e) =>
                    setDraft({ ...draft, propertyId: e.target.value })
                  }
                >
                  <option value="">{labels.listing.selectProperty}</option>
                  {properties.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} — {p.address}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                {labels.listing.unitName}
                <input
                  required
                  maxLength={100}
                  placeholder={labels.listing.unitPlaceholder}
                  value={draft.unitName ?? ''}
                  onChange={(e) =>
                    setDraft({ ...draft, unitName: e.target.value })
                  }
                />
              </label>
              <label>
                {labels.listing.rentalStatus}
                <select
                  value={
                    draft.occupancyStatus ??
                    (draft.seats > 0 ? 'available' : 'unavailable')
                  }
                  onChange={(e) => {
                    const status = e.target.value as
                      'available' | 'rented' | 'unavailable'
                    setDraft({
                      ...draft,
                      occupancyStatus: status,
                      seats:
                        status === 'available' ? Math.max(1, draft.seats) : 0,
                    })
                  }}
                >
                  <option value="available">
                    {labels.listing.rentalStatusOptions.available}
                  </option>
                  <option value="rented">
                    {labels.listing.rentalStatusOptions.rented}
                  </option>
                  <option value="unavailable">
                    {labels.listing.rentalStatusOptions.unavailable}
                  </option>
                </select>
              </label>
            </div>
          )}
          {owner && (
            <label className="rental-kind-picker">
              {labels.listing.rentalKind}
              <select
                value={draft.rentalKind ?? 'room'}
                onChange={(e) =>
                  setDraft(
                    changeRentalKind(
                      draft,
                      e.target.value as 'room' | 'apartment',
                    ),
                  )
                }
              >
                <option value="room">{labels.listing.room}</option>
                <option value="apartment">{labels.listing.apartment}</option>
              </select>
            </label>
          )}
          <div className="matching-grid">
            {field('title', labels.listing.title)}
            {field('area', labels.listing.area)}
            {field('description', labels.listing.description)}
            {field(
              'rent',
              isApartment ? labels.listing.rentApartment : labels.listing.rent,
              'number',
            )}
            {field('utilities', labels.listing.utilities, 'number')}
            {field('deposit', labels.listing.deposit, 'number')}
            {!isApartment && (
              <>
                {field('capacity', labels.listing.capacity, 'number')}
                {field('seats', labels.listing.seats, 'number')}
              </>
            )}
            {isApartment && (
              <label>
                {labels.listing.apartmentAvailability}
                <select
                  value={draft.seats}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      seats: Number(e.target.value),
                      ...(owner
                        ? {
                            occupancyStatus:
                              Number(e.target.value) > 0
                                ? ('available' as const)
                                : draft.occupancyStatus === 'rented'
                                  ? ('rented' as const)
                                  : ('unavailable' as const),
                          }
                        : {}),
                    })
                  }
                >
                  <option value={1}>{labels.listing.available}</option>
                  <option value={0}>{labels.listing.unavailable}</option>
                </select>
              </label>
            )}
            {field('availableFrom', labels.listing.availableFrom, 'date')}
            {field('availableUntil', labels.listing.availableUntil, 'date')}
            {!isApartment && (
              <>
                <Select
                  labels={labels}
                  label={labels.listing.postType}
                  value={draft.type}
                  options={
                    owner
                      ? ['Room for rent', 'Roommate needed']
                      : ['Roommate needed']
                  }
                  change={(v) =>
                    setDraft({
                      ...draft,
                      type: (v ||
                        (owner
                          ? 'Room for rent'
                          : 'Roommate needed')) as MatchListing['type'],
                    })
                  }
                />
                <Select
                  labels={labels}
                  label={labels.listing.rentBasis}
                  value={draft.rentBasis}
                  options={['seat', 'room']}
                  change={(v) => setDraft({ ...draft, rentBasis: v || 'seat' })}
                />
              </>
            )}
            {isApartment && (
              <p className="apartment-price-note">
                {labels.listing.apartmentPriceNote}
              </p>
            )}
            {draft.allowedTenantTypes && (
              <p>
                {labels.listing.allowedTenantTypesNote(
                  draft.allowedTenantTypes
                    .map((t) => optionText(labels, t))
                    .join(', ') || labels.options.any,
                )}
              </p>
            )}
            <Select
              labels={labels}
              label={labels.listing.allowedTenantType}
              value={draft.tenantType}
              options={['Student', 'Job holder', 'Family', 'Other']}
              change={(v) =>
                setDraft({
                  ...draft,
                  tenantType: v,
                  ...(draft.allowedTenantTypes
                    ? { allowedTenantTypes: v ? [v] : [] }
                    : {}),
                })
              }
            />
            <Select
              labels={labels}
              label={labels.listing.genderEligibility}
              value={draft.gender}
              options={['Male', 'Female', 'Other']}
              change={(v) => setDraft({ ...draft, gender: v })}
            />
            {(isApartment ? ['gas'] : ['meal', 'gas']).map((k) => (
              <Select
                labels={labels}
                key={k}
                label={
                  k === 'meal'
                    ? labels.listing.mealSystem
                    : labels.listing.gasType
                }
                value={draft[k as 'meal' | 'gas']}
                options={choices[k]}
                change={(v) => setDraft({ ...draft, [k]: v })}
              />
            ))}
          </div>
          <div>
            <button
              type="button"
              className="secondary"
              disabled={busy || !draft.title.trim()}
              onClick={async () => {
                setMessage('')
                setBusy(true)
                try {
                  const r = await aiListingDescription({
                    title: draft.title,
                    area: draft.area,
                    rent: draft.rent,
                    utilities: draft.utilities,
                    deposit: draft.deposit,
                    rentBasis: draft.rentBasis,
                    availableFrom: draft.availableFrom,
                    rentalKind: draft.rentalKind,
                    amenities: draft.amenities,
                    tenantType: draft.tenantType,
                    smokingRequirement: draft.smokingRequirement,
                  })
                  setDraft((d) => ({
                    ...d,
                    description: `${r.english}\n\n${r.banglaSummary}`.trim(),
                  }))
                  setMessage(labels.listing.draftAdded)
                } catch (e) {
                  setMessage(
                    e instanceof Error ? e.message : labels.listing.draftFailed,
                  )
                } finally {
                  setBusy(false)
                }
              }}
            >
              {labels.listing.draftButton}
            </button>
          </div>
          <fieldset>
            <legend>{labels.listing.photos}</legend>
            <PhotoUploader
              uid={uid}
              listingId={photoListingId()}
              photos={draft.photos ?? []}
              photoHashes={draft.photoHashes ?? []}
              disabled={busy}
              onChange={(next) =>
                setDraft((d) => ({
                  ...d,
                  photos: next.photos,
                  photoHashes: next.photoHashes,
                }))
              }
            />
          </fieldset>
          {owner && (
            <fieldset>
              <legend>{labels.listing.locationLegend}</legend>
              <label>
                {labels.listing.rentTo}
                <select
                  value={draft.rentAudience ?? 'anyone'}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      rentAudience: e.target.value as RentAudience,
                    })
                  }
                >
                  {rentAudiences.map((value) => (
                    <option key={value} value={value}>
                      {labels.listing.rentAudience[value]}
                    </option>
                  ))}
                </select>
              </label>
              {mapsApiKey ? (
                <LocationPicker
                  apiKey={mapsApiKey}
                  mapId={mapId}
                  value={draft.location ?? null}
                  onChange={(point, address) =>
                    setDraft((d) => ({
                      ...d,
                      location: point,
                      address: address ?? d.address,
                    }))
                  }
                />
              ) : (
                <p>{labels.listing.mapsKeyMissing}</p>
              )}
              {draft.location &&
                draft.rentAudience !== 'professionals' &&
                nearby.length > 0 && (
                  <div>
                    <p>{labels.listing.nearbyUniversities}</p>
                    <ul>
                      {nearby.map((n) => (
                        <li key={n.university.id}>
                          {n.university.name} · {n.km.toFixed(1)}{' '}
                          {labels.listing.km} · {labels.listing.commuteLine(n)}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
            </fieldset>
          )}
          {owner && (
            <fieldset>
              <legend>{labels.listing.smokingLegend}</legend>
              <label>
                {labels.listing.smokingQuestion}
                <select
                  value={draft.smokingRequirement ?? 'any'}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      smokingRequirement: e.target.value as SmokingRequirement,
                    })
                  }
                >
                  {(
                    Object.keys(smokingRequirements) as SmokingRequirement[]
                  ).map((value) => (
                    <option key={value} value={value}>
                      {labels.listing.smokingRequirements[value]}
                    </option>
                  ))}
                </select>
              </label>
              <p>{labels.listing.smokingNote}</p>
            </fieldset>
          )}
          {isApartment && (
            <ApartmentFields
              labels={labels}
              value={draft.apartment ?? emptyApartmentDetails()}
              change={(apartment) => setDraft({ ...draft, apartment })}
            />
          )}
          <p>{labels.listing.includedFacilities}</p>
          <Facilities
            labels={labels}
            value={draft.amenities}
            change={(v) => setDraft({ ...draft, amenities: v })}
          />
          {!isApartment && (
            <>
              <h3>{labels.listing.householdConditions}</h3>
              <HabitsForm
                labels={labels}
                value={draft.habits}
                change={(v) => setDraft({ ...draft, habits: v })}
              />
              {draft.type !== 'Room for rent' && (
                <PreferencesForm
                  labels={labels}
                  household
                  value={draft.preferences}
                  change={(v) => setDraft({ ...draft, preferences: v })}
                />
              )}
            </>
          )}
        </fieldset>
        <button className="button primary" disabled={busy}>
          {labels.listing.submit}
        </button>{' '}
        {draft.id && (
          <button
            type="button"
            className="secondary"
            onClick={() => {
              setDraft(fresh())
              setDepositText('0')
            }}
            disabled={busy}
          >
            {labels.listing.cancelEdit}
          </button>
        )}
      </form>
      <p role="status">{message}</p>
      <h3>{labels.listing.yourListings}</h3>
      {!scopedListings.length && <p>{labels.listing.noListings}</p>}
      {scopedListings.map((l) => (
        <article className="matching-list-row" key={l.id}>
          <div>
            <strong>
              {l.unitName ? `${l.unitName} · ` : ''}
              {l.title}
            </strong>
            {owner && (
              <p>
                {properties.find((p) => p.id === l.propertyId)?.name ??
                  labels.listing.unassignedProperty}{' '}
                ·{' '}
                {shown(
                  labels.listing.occupancy,
                  l.occupancyStatus ??
                    (l.seats > 0 ? 'available' : 'unavailable'),
                )}
              </p>
            )}
            <p>
              {l.area} · ৳{l.rent + (l.utilities ?? 0)}{' '}
              {l.utilities == null ? labels.listing.rentOnlyNote : ''} /{' '}
              {optionText(labels, l.rentBasis)} / {labels.listing.month} ·{' '}
              {l.rentalKind === 'apartment'
                ? l.seats
                  ? labels.listing.apartmentAvailable
                  : labels.listing.apartmentUnavailable
                : labels.listing.seatsAvailable(l.seats)}{' '}
              · {shown(labels.listing.status, l.status)}
            </p>
            {l.rentalKind === 'apartment' && l.apartment && (
              <p>{labels.apartment.summary(l.apartment)}</p>
            )}
            {l.authorRole === 'Owner' && (
              <p>
                {labels.listing.smokingRequirementLine(
                  labels.listing.smokingRequirements[
                    l.smokingRequirement ?? 'any'
                  ],
                )}
              </p>
            )}
            {l.needsCompletion && <p>{labels.listing.someDetailsMissing}</p>}
            {l.rejectionReason && (
              <p>{labels.listing.review(l.rejectionReason)}</p>
            )}
          </div>
          <button
            className="secondary"
            disabled={busy}
            onClick={() => {
              setDraft(l)
              setDepositText(String(l.deposit))
              setMessage(labels.listing.editing)
            }}
          >
            {labels.listing.edit}
          </button>
        </article>
      ))}
    </section>
  )
}
export function MatchingReview({
  uid,
  history = false,
  mapsApiKey = '',
  mapId,
}: {
  uid: string
  history?: boolean
  mapsApiKey?: string
  mapId?: string
}) {
  const [listings, setListings] = useState<MatchListing[]>([]),
    [message, setMessage] = useState(''),
    [busy, setBusy] = useState(false)
  const duplicateFlags = findCrossOwnerDuplicates(listings)
  const [scamResults, setScamResults] = useState<
    Record<string, { riskLevel: string; signals: string[] } | string>
  >({})
  const [historyStatus, setHistoryStatus] = useState<'approved' | 'rejected'>(
    'approved',
  )
  const reviewStatus = history ? historyStatus : 'pending'
  const visibleListings = listings.filter(
    (listing) => listing.status === reviewStatus,
  )
  const [reasons, setReasons] = useState<Record<string, string>>({})
  useEffect(
    () =>
      watchMatchListings('admin', uid, setListings, (e) =>
        setMessage(e.message),
      ),
    [uid],
  )
  async function review(l: MatchListing, status: 'approved' | 'rejected') {
    setBusy(true)
    try {
      await reviewMatchListing(l.id, status, reasons[l.id] ?? '', uid)
      setMessage(`Listing ${status}.`)
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'Review failed.')
    } finally {
      setBusy(false)
    }
  }
  return (
    <section className="matching-panel">
      <h2>{history ? 'Listing history' : 'Pending listing review'}</h2>
      <p>
        {history
          ? 'Previously approved and rejected posts. Approved posts remain visible in the client portal.'
          : 'Review new owner rentals and client roommate posts. Completed reviews move to Listing history.'}
      </p>
      <p role="status">{message}</p>
      {history && (
        <div className="matching-checks" aria-label="Review status">
          {(['approved', 'rejected'] as const).map((status) => (
            <button
              key={status}
              type="button"
              aria-pressed={reviewStatus === status}
              onClick={() => setHistoryStatus(status)}
            >
              {status[0].toUpperCase() + status.slice(1)} (
              {listings.filter((listing) => listing.status === status).length})
            </button>
          ))}
        </div>
      )}
      {!visibleListings.length && <p>No {reviewStatus} listings.</p>}
      {visibleListings.map((l) => {
        const duplicates = duplicateFlags[l.id] ?? []
        return (
          <article className="matching-review" key={l.id}>
            <h3>
              {l.title} · {l.status}
            </h3>
            {duplicates.length > 0 && (
              <p role="alert">
                Possible duplicate photos: shares photos with{' '}
                {duplicates.length} listing(s) from another owner (
                {duplicates.join(', ')}). Check before approving.
              </p>
            )}
            {l.photos && l.photos.length > 0 && (
              <ul className="photo-previews" aria-label="Listing photos">
                {l.photos.map((url, i) => (
                  <li key={url}>
                    <img
                      src={url}
                      alt={`${l.title} photo ${i + 1}`}
                      loading="lazy"
                      width={120}
                      height={90}
                    />
                  </li>
                ))}
              </ul>
            )}
            {!l.photos?.length && <p>No photos uploaded.</p>}
            <div>
              <button
                type="button"
                className="secondary"
                onClick={async () => {
                  try {
                    const r = await aiScamCheck(
                      `${l.title}\n${l.area}\n${l.description}\nRent ${l.rent}, utilities ${l.utilities ?? 'not given'}, deposit ${l.deposit}`,
                    )
                    setScamResults((prev) => ({ ...prev, [l.id]: r }))
                  } catch (e) {
                    setScamResults((prev) => ({
                      ...prev,
                      [l.id]: e instanceof Error ? e.message : 'Check failed.',
                    }))
                  }
                }}
              >
                Run advisory scam check
              </button>
              {scamResults[l.id] && (
                <p role="status">
                  {typeof scamResults[l.id] === 'string'
                    ? (scamResults[l.id] as string)
                    : `Advisory risk: ${(scamResults[l.id] as { riskLevel: string }).riskLevel}. ${(scamResults[l.id] as { signals: string[] }).signals.join('; ') || 'No signals listed.'} The administrator decides.`}
                </p>
              )}
            </div>
            {l.location && mapsApiKey && (
              <NearbyMap
                apiKey={mapsApiKey}
                mapId={mapId}
                listing={l.location}
                universities={[...SEED_UNIVERSITIES]}
                height={220}
              />
            )}
            {l.location && !mapsApiKey && (
              <p>
                Pin: {l.location.lat.toFixed(5)}, {l.location.lng.toFixed(5)}{' '}
                (map key not configured)
              </p>
            )}
            <p>
              {l.authorName} · {l.area} · {l.type}{' '}
              {l.unitName ? `· ${l.unitName}` : ''}{' '}
              {l.occupancyStatus ? `· ${l.occupancyStatus}` : ''}
            </p>
            <p>
              ৳{l.rent} rent +{' '}
              {l.utilities == null
                ? 'Utilities not specified'
                : `৳${l.utilities} utilities`}{' '}
              / {l.rentBasis} / month · Deposit ৳{l.deposit}
            </p>
            <p>
              {l.rentalKind === 'apartment'
                ? l.seats
                  ? 'Apartment available'
                  : 'Apartment unavailable'
                : `${l.seats} / ${l.capacity} seats`}{' '}
              · {l.availableFrom || 'Available from: Not provided'} to{' '}
              {l.availableUntil || 'open ended'}
            </p>
            {l.rentalKind === 'apartment' && l.apartment && (
              <p>{apartmentSummary(l.apartment)}</p>
            )}
            <p>{l.description}</p>
            {l.authorRole === 'Owner' && (
              <p>
                Tenant smoking requirement:{' '}
                {smokingRequirementLabel(l.smokingRequirement)}
              </p>
            )}
            <p>
              Eligibility:{' '}
              {l.allowedTenantTypes?.join(', ') ||
                l.tenantType ||
                'Any tenant type'}{' '}
              · {l.gender || 'Any gender'}
            </p>
            <p>
              Facilities: {l.amenities.join(', ') || 'Unspecified'} · Meal:{' '}
              {l.meal || 'Unspecified'} · Gas: {l.gas || 'Unspecified'}
            </p>
            {l.rentalKind !== 'apartment' && (
              <details>
                <summary>Household conditions and preferences</summary>
                <pre>
                  {JSON.stringify(
                    { habits: l.habits, preferences: l.preferences },
                    null,
                    2,
                  )}
                </pre>
              </details>
            )}
            {l.importSource && (
              <details>
                <summary>
                  Original imported information ({l.importSource.rowId})
                </summary>
                <dl>
                  {Object.entries(l.importSource.raw).map(([key, value]) => (
                    <div key={key}>
                      <dt>{key}</dt>
                      <dd>{value || 'Not provided'}</dd>
                    </div>
                  ))}
                </dl>
              </details>
            )}
            {l.needsCompletion && (
              <p className="notice">
                Some optional imported details are not provided. Review the
                supplied facts before approval.
              </p>
            )}
            {l.status === 'pending' ? (
              <>
                <label>
                  Rejection reason
                  <input
                    value={reasons[l.id] ?? ''}
                    onChange={(e) =>
                      setReasons({ ...reasons, [l.id]: e.target.value })
                    }
                    maxLength={1000}
                  />
                </label>
                <button
                  className="primary"
                  disabled={busy}
                  onClick={() => review(l, 'approved')}
                >
                  Approve
                </button>{' '}
                <button
                  className="secondary"
                  disabled={busy || !reasons[l.id]?.trim()}
                  onClick={() => review(l, 'rejected')}
                >
                  Reject
                </button>
              </>
            ) : (
              <p>{l.rejectionReason}</p>
            )}
          </article>
        )
      })}
    </section>
  )
}
