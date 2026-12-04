import { useEffect, useState } from 'react'
import type {
  Habits,
  Preferences,
  MatchListing,
  MatchProfile,
} from './matching'
import { emptyMatchListing, emptyMatchProfile } from './matching'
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
}: {
  value: Habits
  change: (v: Habits) => void
  preferences?: boolean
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
        Your answers are private. They are used to rank published rooms and are
        not displayed on public posts.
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
              setMessage('Matching profile deleted.')
            } catch (e) {
              setMessage(String(e))
            } finally {
              setBusy(false)
            }
          }}
        >
          Delete matching profile
        </button>
      </form>
      <p role="status">{message}</p>
    </section>
  )
}
export function ListingPublisher({
  uid,
  name,
  owner = false,
}: {
  uid: string
  name: string
  owner?: boolean
}) {
  const [listings, setListings] = useState<MatchListing[]>([])
  const fresh = () => ({
    ...emptyMatchListing(),
    id: '',
    authorUid: uid,
    authorName: name,
    authorRole: owner ? ('Owner' as const) : ('Student' as const),
    type: owner ? 'Room for rent' : 'Roommate needed',
  })
  const [draft, setDraft] = useState<MatchListing>(fresh),
    [busy, setBusy] = useState(false),
    [message, setMessage] = useState('')
  useEffect(
    () =>
      watchMatchListings('owner', uid, setListings, (e) =>
        setMessage(e.message),
      ),
    [uid],
  )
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
          required={key !== 'availableUntil'}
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
          value={draft[key]}
          onChange={(e) =>
            setDraft({
              ...draft,
              [key]:
                type === 'number' ? Number(e.target.value) : e.target.value,
            })
          }
        />
      </label>
    )
  }
  return (
    <section className="matching-panel">
      <h2>{draft.id ? 'Edit listing' : 'Publish a room'}</h2>
      <p>
        Listing details and household preferences are public after approval.
        Every edit returns the post to review.
      </p>
      <form
        onSubmit={async (e) => {
          e.preventDefault()
          setBusy(true)
          setMessage('')
          try {
            await saveMatchListing(draft)
            setDraft(fresh())
            setMessage('Saved and submitted for admin review.')
          } catch (e) {
            setMessage(e instanceof Error ? e.message : 'Unable to publish.')
          } finally {
            setBusy(false)
          }
        }}
      >
        <fieldset disabled={busy}>
          <legend>Room details</legend>
          <div className="matching-grid">
            {field('title', 'Title')}
            {field('area', 'Area and city')}
            {field('description', 'Description')}
            {field('rent', 'Monthly rent (৳)', 'number')}
            {field(
              'utilities',
              'Monthly utilities per advertised unit (৳)',
              'number',
            )}
            {field('deposit', 'One-time deposit (৳)', 'number')}
            {field('capacity', 'Total seats', 'number')}
            {field('seats', 'Available seats', 'number')}
            {field('availableFrom', 'Available from', 'date')}
            {field('availableUntil', 'Available until (optional)', 'date')}
            <Select
              label="Post type"
              value={draft.type}
              options={
                owner
                  ? ['Room for rent', 'Roommate needed', 'Sublet needed']
                  : ['Roommate needed', 'Sublet needed']
              }
              change={(v) =>
                setDraft({
                  ...draft,
                  type: v || (owner ? 'Room for rent' : 'Roommate needed'),
                })
              }
            />
            <Select
              label="Rent basis"
              value={draft.rentBasis}
              options={['seat', 'room']}
              change={(v) => setDraft({ ...draft, rentBasis: v || 'seat' })}
            />
            <Select
              label="Allowed tenant type (blank means any)"
              value={draft.tenantType}
              options={['Student', 'Job holder', 'Family', 'Other']}
              change={(v) => setDraft({ ...draft, tenantType: v })}
            />
            <Select
              label="Gender eligibility (blank means any)"
              value={draft.gender}
              options={['Male', 'Female', 'Other']}
              change={(v) => setDraft({ ...draft, gender: v })}
            />
            {['meal', 'gas'].map((k) => (
              <Select
                key={k}
                label={k === 'meal' ? 'Meal system' : 'Gas type'}
                value={draft[k as 'meal' | 'gas']}
                options={choices[k]}
                change={(v) => setDraft({ ...draft, [k]: v })}
              />
            ))}
          </div>
          <p>Included facilities</p>
          <Facilities
            value={draft.amenities}
            change={(v) => setDraft({ ...draft, amenities: v })}
          />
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
        </fieldset>
        <button className="button primary" disabled={busy}>
          Submit for approval
        </button>{' '}
        {draft.id && (
          <button
            type="button"
            className="secondary"
            onClick={() => setDraft(fresh())}
            disabled={busy}
          >
            Cancel edit
          </button>
        )}
      </form>
      <p role="status">{message}</p>
      <h3>Your published and pending listings</h3>
      {!listings.length && <p>No listings yet.</p>}
      {listings.map((l) => (
        <article className="matching-list-row" key={l.id}>
          <div>
            <strong>{l.title}</strong>
            <p>
              {l.area} · ৳{l.rent + l.utilities} / {l.rentBasis} / month ·{' '}
              {l.seats} available · {l.status}
            </p>
            {l.rejectionReason && <p>Review: {l.rejectionReason}</p>}
          </div>
          <button
            className="secondary"
            disabled={busy}
            onClick={() => {
              setDraft(l)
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
export function MatchingReview({ uid }: { uid: string }) {
  const [listings, setListings] = useState<MatchListing[]>([]),
    [message, setMessage] = useState(''),
    [busy, setBusy] = useState(false)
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
      <h2>Live room listing review</h2>
      <p>
        Approved rooms appear in the public feed. Reviews are recorded in
        Firestore.
      </p>
      <p role="status">{message}</p>
      {!listings.length && <p>No submitted listings.</p>}
      {listings.map((l) => (
        <article className="matching-review" key={l.id}>
          <h3>
            {l.title} · {l.status}
          </h3>
          <p>
            {l.authorName} · {l.area} · {l.type}
          </p>
          <p>
            ৳{l.rent} rent + ৳{l.utilities} utilities / {l.rentBasis} / month ·
            Deposit ৳{l.deposit}
          </p>
          <p>
            {l.seats} / {l.capacity} seats · {l.availableFrom} to{' '}
            {l.availableUntil || 'open ended'}
          </p>
          <p>{l.description}</p>
          <p>
            Eligibility: {l.tenantType || 'Any tenant type'} ·{' '}
            {l.gender || 'Any gender'}
          </p>
          <p>
            Facilities: {l.amenities.join(', ') || 'Unspecified'} · Meal:{' '}
            {l.meal || 'Unspecified'} · Gas: {l.gas || 'Unspecified'}
          </p>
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
