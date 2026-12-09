import { useEffect, useState } from 'react'
import {
  ListingPublisher,
  watchProperties,
  watchMatchListings,
  saveProperty,
  emptyProperty,
  propertyInventory,
} from '@shared'
import type { OwnerProperty, MatchListing } from '@shared'

export function PropertyWorkspace({
  uid,
  name,
  view,
  navigate,
}: {
  uid: string
  name: string
  view: string
  navigate: (view: string) => void
}) {
  const [properties, setProperties] = useState<OwnerProperty[]>([])
  const [listings, setListings] = useState<MatchListing[]>([])
  const [selected, setSelected] = useState('')
  const [propertyDraft, setDraft] = useState<OwnerProperty | null>(null)
  const [loading, setLoading] = useState(true),
    [listingsLoading, setListingsLoading] = useState(true),
    [error, setError] = useState(''),
    [busy, setBusy] = useState(false)
  useEffect(
    () =>
      watchProperties(
        uid,
        (p) => {
          setProperties(p)
          setLoading(false)
        },
        (e) => {
          setError(e.message)
          setLoading(false)
        },
      ),
    [uid],
  )
  useEffect(
    () =>
      watchMatchListings(
        'owner',
        uid,
        (l) => {
          setListings(l)
          setListingsLoading(false)
        },
        (e) => {
          setError(e.message)
          setListingsLoading(false)
        },
      ),
    [uid],
  )
  const draft = view === 'Property details' ? propertyDraft : null
  const active =
    view === 'Property details'
      ? properties.find((p) => p.id === selected)
      : undefined
  const units = active
    ? listings.filter((l) => l.propertyId === active.id)
    : listings
  const inventory = propertyInventory(units)
  const unassigned = listings.filter(
    (l) => !properties.some((p) => p.id === l.propertyId),
  )
  function open(p: OwnerProperty) {
    setSelected(p.id)
    setDraft(null)
    navigate('Property details')
  }
  function add() {
    setDraft(emptyProperty(uid))
    setSelected('')
    setError('')
    navigate('Property details')
  }
  if (loading || listingsLoading)
    return <p role="status">Loading your properties and listings…</p>
  const stats = (
    <div className="stats">
      <div>
        <span>Listed rooms</span>
        <strong>{inventory.rooms.total}</strong>
        <small>
          {inventory.rooms.rented} rented · {inventory.rooms.available} with
          vacancies · {inventory.rooms.unavailable} unavailable
        </small>
      </div>
      <div>
        <span>Listed apartments</span>
        <strong>{inventory.apartments.total}</strong>
        <small>
          {inventory.apartments.rented} rented ·{' '}
          {inventory.apartments.available} available ·{' '}
          {inventory.apartments.unavailable} unavailable
        </small>
      </div>
      <div>
        <span>Available room seats</span>
        <strong>{inventory.availableSeats}</strong>
        <small>{inventory.rooms.partiallyOccupied} partly occupied rooms</small>
      </div>
      <div>
        <span>Pending review</span>
        <strong>{units.filter((l) => l.status === 'pending').length}</strong>
        <small>Rental status and review status are separate</small>
      </div>
    </div>
  )
  return (
    <>
      {error && (
        <p className="notice" role="alert">
          {error}
        </p>
      )}
      {view === 'Overview' && (
        <>
          <div className="section-title">
            <h2>{properties.length} properties</h2>
            <button className="primary" onClick={add}>
              + Add property
            </button>
          </div>
          {stats}
        </>
      )}
      {view === 'Live listings' ? (
        <>
          <p className="notice">
            Choose the property for every room or apartment. Create a property
            under Property details first. Existing unassigned posts can be
            linked by editing them below.
          </p>
          <ListingPublisher
            key={uid}
            uid={uid}
            name={name}
            owner
            properties={properties}
            mapsApiKey={import.meta.env.VITE_GOOGLE_MAPS_API_KEY ?? ''}
            mapId={import.meta.env.VITE_GOOGLE_MAP_ID}
          />
        </>
      ) : (
        <>
          {!active && !draft && (
            <section className="card">
              <div className="section-title">
                <h2>Your properties</h2>
                <button className="primary" onClick={add}>
                  + Add property
                </button>
              </div>
              <p>
                Each property appears once. Open its name to view its details,
                rental status and advertisements.
              </p>
              {!properties.length && (
                <div className="empty">
                  <h3>No properties yet</h3>
                  <p>
                    Add your first house or building, then publish its rooms or
                    apartments.
                  </p>
                </div>
              )}
              <div className="property-grid">
                {properties.map((p) => {
                  const summary = propertyInventory(
                    listings.filter((l) => l.propertyId === p.id),
                  )
                  return (
                    <button
                      className="property-card"
                      key={p.id}
                      onClick={() => open(p)}
                    >
                      <span className="room-icon" aria-hidden="true">
                        ⌂
                      </span>
                      <h3>{p.name}</h3>
                      <p>{p.address}</p>
                      <p>
                        {summary.rooms.total} rooms · {summary.apartments.total}{' '}
                        apartments listed
                      </p>
                      <p>
                        {summary.rooms.available + summary.apartments.available}{' '}
                        with vacancies ·{' '}
                        {summary.rooms.rented + summary.apartments.rented}{' '}
                        rented
                      </p>
                      <span>View property →</span>
                    </button>
                  )
                })}
              </div>
            </section>
          )}
          {draft && (
            <form
              className="card form"
              onSubmit={async (e) => {
                e.preventDefault()
                setBusy(true)
                setError('')
                try {
                  const id = await saveProperty(draft, properties)
                  setSelected(id)
                  setDraft(null)
                } catch (e) {
                  setError(
                    e instanceof Error ? e.message : 'Could not save property.',
                  )
                } finally {
                  setBusy(false)
                }
              }}
            >
              <fieldset disabled={busy}>
                <legend>{draft.id ? 'Edit property' : 'Add a property'}</legend>
                <div className="form-grid">
                  {(
                    ['name', 'address', 'contact', 'phone', 'email'] as const
                  ).map((key) => (
                    <label key={key}>
                      {
                        {
                          name: 'Unique property name',
                          address: 'Property address / area',
                          contact: 'Manager / owner name (optional)',
                          phone: 'Phone (optional)',
                          email: 'Email (optional)',
                        }[key]
                      }
                      <input
                        type={
                          key === 'email'
                            ? 'email'
                            : key === 'phone'
                              ? 'tel'
                              : 'text'
                        }
                        required={key === 'name' || key === 'address'}
                        maxLength={
                          key === 'address'
                            ? 300
                            : key === 'email'
                              ? 320
                              : key === 'phone'
                                ? 40
                                : 100
                        }
                        value={draft[key]}
                        onChange={(e) =>
                          setDraft({ ...draft, [key]: e.target.value })
                        }
                      />
                    </label>
                  ))}
                  <label>
                    Property type
                    <select
                      value={draft.kind}
                      onChange={(e) =>
                        setDraft({ ...draft, kind: e.target.value })
                      }
                    >
                      {[
                        'Residential building',
                        'House',
                        'Hostel',
                        'Hotel',
                        'Student residence',
                        'Shared apartment',
                      ].map((k) => (
                        <option key={k}>{k}</option>
                      ))}
                    </select>
                  </label>
                </div>
                <label>
                  Property description
                  <textarea
                    maxLength={2000}
                    rows={4}
                    value={draft.description}
                    onChange={(e) =>
                      setDraft({ ...draft, description: e.target.value })
                    }
                  />
                </label>
                <div className="actions">
                  <button className="primary" disabled={busy}>
                    Save property
                  </button>
                  <button
                    type="button"
                    className="secondary"
                    disabled={busy}
                    onClick={() => setDraft(null)}
                  >
                    Cancel
                  </button>
                </div>
              </fieldset>
            </form>
          )}
          {active && !draft && (
            <>
              <section className="card">
                <div className="section-title">
                  <button
                    className="text-button"
                    onClick={() => setSelected('')}
                  >
                    ← All properties
                  </button>
                  <button
                    className="secondary"
                    onClick={() => setDraft(active)}
                  >
                    Edit property
                  </button>
                </div>
                <h2>{active.name}</h2>
                <p>
                  {active.kind} · {active.address}
                </p>
                <p>{active.description}</p>
                {active.contact && <p>Manager: {active.contact}</p>}
                {active.phone && <p>Phone: {active.phone}</p>}
                {active.email && <p>Email: {active.email}</p>}
              </section>
              {stats}
              <p className="inventory-note">
                Counts cover this property's listed units across all review
                statuses. A partly occupied room counts as one room with
                vacancies. “Rented” requires an explicit rented status;
                unavailable units are counted separately.
              </p>
              <ListingPublisher
                key={`${uid}-${active.id}`}
                uid={uid}
                name={name}
                owner
                properties={properties}
                propertyId={active.id}
                mapsApiKey={import.meta.env.VITE_GOOGLE_MAPS_API_KEY ?? ''}
                mapId={import.meta.env.VITE_GOOGLE_MAP_ID}
              />
            </>
          )}
          {unassigned.length > 0 && !draft && (
            <section className="card">
              <h2>{unassigned.length} unassigned existing listings</h2>
              <p>
                These posts have not been linked to a property. Open Live
                listings and edit each post to select its property and room /
                apartment number. Their previous data is preserved.
              </p>
              <button
                className="secondary"
                onClick={() => navigate('Live listings')}
              >
                Assign existing listings
              </button>
            </section>
          )}
        </>
      )}
    </>
  )
}
