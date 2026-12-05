import type { OwnerProperty } from './properties'
import { normalizedName } from './properties'
import { useEffect, useState } from 'react'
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
function Select({
  label,
  value,
  options,
  change,
}: {
  label: string
  value: string
  options: string[]
  change: (v: string) => void
}) {
  return (
    <label>
      {label}
      <select value={value} onChange={(e) => change(e.target.value)}>
        <option value="">No preference / unspecified</option>
        {options.map((o) => (
          <option key={o}>{o}</option>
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
}: {
  value: Habits
  change: (v: Habits) => void
  preferences?: boolean
  personal?: boolean
}) {
  return (
    <div className="matching-grid">
      {['smoking', 'sleep'].map((k) => (
        <Select
          key={k}
          label={
            k === 'smoking'
              ? preferences
                ? 'Accepted smoking habit'
                : personal
                  ? 'Your smoking habit'
                  : 'Household smoking habit'
              : preferences
                ? 'Preferred sleep schedule'
                : 'Usual sleep schedule'
          }
          value={String(value[k as keyof Habits])}
          options={choices[k]}
          change={(v) => change({ ...value, [k]: v })}
        />
      ))}
      {(['cleanliness', 'guests', 'noise'] as const).map((k) => (
        <label key={k}>
          {k === 'cleanliness'
            ? 'Cleanliness (1 relaxed, 5 very tidy)'
            : k === 'guests'
              ? 'Guests (1 rarely, 5 frequently)'
              : 'Noise (1 quiet, 5 lively)'}
          <select
            value={value[k]}
            onChange={(e) => change({ ...value, [k]: Number(e.target.value) })}
          >
            <option value={0}>No preference / unspecified</option>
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
}: {
  value: string[]
  change: (v: string[]) => void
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
          {f}
        </label>
      ))}
    </div>
  )
}
function PreferencesForm({
  value,
  change,
  household = false,
}: {
  value: Preferences
  change: (v: Preferences) => void
  household?: boolean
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
          ? 'Household roommate preferences'
          : 'Your preferred living conditions'}
      </legend>
      <HabitsForm
        value={value}
        preferences
        change={(v) => change({ ...value, ...v })}
      />
      {!household && (
        <>
          <div className="matching-grid">
            {['meal', 'gas'].map((k) => (
              <Select
                key={k}
                label={k === 'meal' ? 'Meal preference' : 'Gas preference'}
                value={String(value[k as 'meal' | 'gas'])}
                options={choices[k]}
                change={(v) => change({ ...value, [k]: v })}
              />
            ))}
          </div>
          <p>Preferred facilities</p>
          <Facilities
            value={value.amenities}
            change={(v) => change({ ...value, amenities: v })}
          />
        </>
      )}
      <p>
        Essential conditions require an exact match. Unknown details cannot
        satisfy them.
      </p>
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
            {k} essential
          </label>
        ))}
      </div>
    </fieldset>
  )
}
export function MatchingProfile({ uid }: { uid: string }) {
  const [profile, setProfile] = useState<MatchProfile>(emptyMatchProfile)
  const [loading, setLoading] = useState(true),
    [busy, setBusy] = useState(false),
    [message, setMessage] = useState('')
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
  if (loading) return <p role="status">Loading preferences…</p>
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
        value={profile[key]}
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
      <h1>Your matching profile</h1>
      <p>
        Your answers are private. Save them, then open My matches to see results
        based on your latest saved preferences. Area, monthly budget, move-in
        date and listing eligibility filter the results. Other preferences rank
        them; mark a condition Essential to require an exact match.
      </p>
      <form
        onSubmit={async (e) => {
          e.preventDefault()
          setBusy(true)
          setMessage('')
          try {
            await saveMatchProfile(uid, profile)
            setMessage('Preferences saved. Your matches are ready.')
          } catch (e) {
            setMessage(e instanceof Error ? e.message : 'Unable to save.')
          } finally {
            setBusy(false)
          }
        }}
      >
        <fieldset disabled={busy}>
          <legend>Room requirements</legend>
          <div className="matching-grid">
            {field('area', 'Preferred area or city', 'text')}
            {field(
              'minBudget',
              'Minimum monthly rent plus utilities (৳)',
              'number',
            )}
            {field(
              'maxBudget',
              'Maximum monthly rent plus utilities (৳)',
              'number',
            )}
            {field('moveIn', 'Move-in date (optional)', 'date')}
            <Select
              label="Tenant type"
              value={profile.occupation}
              options={['Student', 'Job holder', 'Family', 'Other']}
              change={(v) => setProfile({ ...profile, occupation: v })}
            />
            <Select
              label="Gender (optional; only used for explicit listing eligibility)"
              value={profile.gender}
              options={['Male', 'Female', 'Other']}
              change={(v) => setProfile({ ...profile, gender: v })}
            />
          </div>
        </fieldset>
        <fieldset disabled={busy}>
          <legend>Your living habits</legend>
          <HabitsForm
            personal
            value={profile.habits}
            change={(v) => setProfile({ ...profile, habits: v })}
          />
        </fieldset>
        <fieldset disabled={busy}>
          <PreferencesForm
            value={profile.preferences}
            change={(v) => setProfile({ ...profile, preferences: v })}
          />
        </fieldset>
        <button className="button primary" disabled={busy}>
          Save preferences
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
              setMessage('Preferences cleared.')
            } catch (e) {
              setMessage(String(e))
            } finally {
              setBusy(false)
            }
          }}
        >
          Clear Preferences
        </button>
      </form>
      <p role="status">{message}</p>
    </section>
  )
}
function ApartmentFields({
  value,
  change,
}: {
  value: ApartmentDetails
  change: (value: ApartmentDetails) => void
}) {
  const fields: {
    key: keyof Omit<ApartmentDetails, 'livingRoom' | 'diningRoom'>
    label: string
    min: number
    max: number
  }[] = [
    {
      key: 'rooms',
      label: 'Total rooms (bedrooms and other living rooms)',
      min: 1,
      max: 50,
    },
    { key: 'bedrooms', label: 'Bedrooms', min: 0, max: value.rooms ?? 50 },
    { key: 'bathrooms', label: 'Bathrooms / washrooms', min: 1, max: 50 },
    { key: 'balconies', label: 'Balconies', min: 0, max: 50 },
    { key: 'kitchens', label: 'Kitchens', min: 1, max: 10 },
    {
      key: 'floor',
      label: 'Floor number (0 for ground floor)',
      min: 0,
      max: 200,
    },
    { key: 'areaSqft', label: 'Apartment size (sq ft)', min: 100, max: 100000 },
  ]
  return (
    <fieldset className="apartment-fields">
      <legend>Apartment layout</legend>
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
              ? 'Separate living room'
              : 'Separate dining room'}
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
              <option value="">Not provided — select an option</option>
              <option value="true">Yes</option>
              <option value="false">No</option>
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
}: {
  uid: string
  name: string
  owner?: boolean
  properties?: OwnerProperty[]
  propertyId?: string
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
  const [draft, setDraft] = useState<MatchListing>(fresh),
    [depositText, setDepositText] = useState(() => String(draft.deposit)),
    [busy, setBusy] = useState(false),
    [message, setMessage] = useState('')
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
            !['availableUntil', 'availableFrom', 'utilities', 'deposit'].includes(
              key,
            )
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
          ? 'Edit listing'
          : owner
            ? 'Publish a room or apartment'
            : 'Publish a room'}
      </h2>
      <p>
        Listing details and household preferences are public after approval.
        Every edit returns the post to review.
      </p>
      {draft.needsCompletion && (
        <p className="notice">
          This post contains unspecified details. Blank optional fields will be
          shown as Not provided. Original CSV information is preserved.
        </p>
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
              throw new Error(
                'Choose one of your properties before submitting.',
              )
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
              throw new Error(
                'This room or apartment number already has a listing in this property. Edit that listing instead.',
              )
            await saveMatchListing(draft)
            setDraft(fresh())
            setDepositText('0')
            setMessage('Saved and submitted for admin review.')
          } catch (e) {
            setMessage(e instanceof Error ? e.message : 'Unable to publish.')
          } finally {
            setBusy(false)
          }
        }}
      >
        <fieldset disabled={busy}>
          <legend>{isApartment ? 'Apartment details' : 'Room details'}</legend>
          {owner && (
            <div className="matching-grid">
              <label>
                Property
                <select
                  required
                  value={draft.propertyId ?? ''}
                  onChange={(e) =>
                    setDraft({ ...draft, propertyId: e.target.value })
                  }
                >
                  <option value="">Select a property</option>
                  {properties.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} — {p.address}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Room / apartment number or name
                <input
                  required
                  maxLength={100}
                  placeholder="e.g. Room 201 or Apartment 3A"
                  value={draft.unitName ?? ''}
                  onChange={(e) =>
                    setDraft({ ...draft, unitName: e.target.value })
                  }
                />
              </label>
              <label>
                Rental status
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
                    Available (including partly occupied rooms)
                  </option>
                  <option value="rented">Rented / fully occupied</option>
                  <option value="unavailable">Unavailable / off market</option>
                </select>
              </label>
            </div>
          )}
          {owner && (
            <label className="rental-kind-picker">
              What would you like to rent out?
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
                <option value="room">Room</option>
                <option value="apartment">Apartment</option>
              </select>
            </label>
          )}
          <div className="matching-grid">
            {field('title', 'Title')}
            {field('area', 'Area and city')}
            {field('description', 'Description')}
            {field(
              'rent',
              isApartment
                ? 'Monthly rent for the whole apartment (৳)'
                : 'Monthly rent (৳)',
              'number',
            )}
            {field(
              'utilities',
              'Monthly utilities per advertised unit (৳)',
              'number',
            )}
            {field('deposit', 'One-time deposit (৳)', 'number')}
            {!isApartment && (
              <>
                {field('capacity', 'Total seats', 'number')}
                {field('seats', 'Available seats', 'number')}
              </>
            )}
            {isApartment && (
              <label>
                Apartment availability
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
                  <option value={1}>Available</option>
                  <option value={0}>Unavailable</option>
                </select>
              </label>
            )}
            {field('availableFrom', 'Available from', 'date')}
            {field('availableUntil', 'Available until (optional)', 'date')}
            {!isApartment && (
              <>
                <Select
                  label="Post type"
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
                  label="Rent basis"
                  value={draft.rentBasis}
                  options={['seat', 'room']}
                  change={(v) => setDraft({ ...draft, rentBasis: v || 'seat' })}
                />
              </>
            )}
            {isApartment && (
              <p className="apartment-price-note">
                Rent and utilities are for the entire apartment per month.
              </p>
            )}
            {draft.allowedTenantTypes && (
              <p>
                Allowed tenant types:{' '}
                {draft.allowedTenantTypes.join(', ') || 'Any'}. Selecting a type
                below replaces this list.
              </p>
            )}
            <Select
              label="Allowed tenant type (blank means any)"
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
              label="Gender eligibility (blank means any)"
              value={draft.gender}
              options={['Male', 'Female', 'Other']}
              change={(v) => setDraft({ ...draft, gender: v })}
            />
            {(isApartment ? ['gas'] : ['meal', 'gas']).map((k) => (
              <Select
                key={k}
                label={k === 'meal' ? 'Meal system' : 'Gas type'}
                value={draft[k as 'meal' | 'gas']}
                options={choices[k]}
                change={(v) => setDraft({ ...draft, [k]: v })}
              />
            ))}
          </div>
          {owner && (
            <fieldset>
              <legend>Tenant smoking requirement</legend>
              <label>
                Who can rent this room or apartment?
                <select
                  value={draft.smokingRequirement ?? 'any'}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      smokingRequirement: e.target.value as SmokingRequirement,
                    })
                  }
                >
                  {Object.entries(smokingRequirements).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>
              <p>
                This condition applies to this post only. Restricted posts
                appear in matching results only when the tenant's stated smoking
                habit satisfies the requirement. Unanswered habits cannot
                satisfy a restriction.
              </p>
            </fieldset>
          )}
          {isApartment && (
            <ApartmentFields
              value={draft.apartment ?? emptyApartmentDetails()}
              change={(apartment) => setDraft({ ...draft, apartment })}
            />
          )}
          <p>Included facilities</p>
          <Facilities
            value={draft.amenities}
            change={(v) => setDraft({ ...draft, amenities: v })}
          />
          {!isApartment && (
            <>
              <h3>Household conditions</h3>
              <HabitsForm
                value={draft.habits}
                change={(v) => setDraft({ ...draft, habits: v })}
              />
              {draft.type !== 'Room for rent' && (
                <PreferencesForm
                  household
                  value={draft.preferences}
                  change={(v) => setDraft({ ...draft, preferences: v })}
                />
              )}
            </>
          )}
        </fieldset>
        <button className="button primary" disabled={busy}>
          Submit for approval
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
            Cancel edit
          </button>
        )}
      </form>
      <p role="status">{message}</p>
      <h3>Your published and pending listings</h3>
      {!scopedListings.length && <p>No listings yet.</p>}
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
                  'Unassigned property — edit to assign'}{' '}
                ·{' '}
                {l.occupancyStatus ??
                  (l.seats > 0 ? 'available' : 'unavailable')}
              </p>
            )}
            <p>
              {l.area} · ৳{l.rent + (l.utilities ?? 0)}{' '}
              {l.utilities == null
                ? '(rent only; utilities not specified)'
                : ''}{' '}
              / {l.rentBasis} / month ·{' '}
              {l.rentalKind === 'apartment'
                ? l.seats
                  ? 'Apartment available'
                  : 'Apartment unavailable'
                : `${l.seats} seats available`}{' '}
              · {l.status}
            </p>
            {l.rentalKind === 'apartment' && l.apartment && (
              <p>{apartmentSummary(l.apartment)}</p>
            )}
            {l.authorRole === 'Owner' && (
              <p>
                Tenant smoking requirement:{' '}
                {smokingRequirementLabel(l.smokingRequirement)}
              </p>
            )}
            {l.needsCompletion && (
              <p>Some optional details are not provided.</p>
            )}
            {l.rejectionReason && <p>Review: {l.rejectionReason}</p>}
          </div>
          <button
            className="secondary"
            disabled={busy}
            onClick={() => {
              setDraft(l)
              setDepositText(String(l.deposit))
              setMessage('Editing listing. Submit to request approval again.')
            }}
          >
            Edit
          </button>
        </article>
      ))}
    </section>
  )
}
export function MatchingReview({
  uid,
  history = false,
}: {
  uid: string
  history?: boolean
}) {
  const [listings, setListings] = useState<MatchListing[]>([]),
    [message, setMessage] = useState(''),
    [busy, setBusy] = useState(false)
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
      {visibleListings.map((l) => (
        <article className="matching-review" key={l.id}>
          <h3>
            {l.title} · {l.status}
          </h3>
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
      ))}
    </section>
  )
}
