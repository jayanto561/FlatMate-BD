import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import {
  onAuth,
  ListingPublisher,
  signInWithGoogle,
  signOutUser,
  upsertUser,
  type User,
} from '@shared'

type Room = {
  id: number
  name: string
  type: string
  rent: number
  capacity: number
  available: number
  status: string
}
const initialRooms: Room[] = [
  {
    id: 1,
    name: 'Sunlit single room · 201',
    type: 'Single room',
    rent: 8500,
    capacity: 1,
    available: 1,
    status: 'Approved',
  },
  {
    id: 2,
    name: 'Campus twin room · 202',
    type: 'Shared room',
    rent: 5500,
    capacity: 2,
    available: 1,
    status: 'Approved',
  },
  {
    id: 3,
    name: 'Balcony room · 301',
    type: 'Single room',
    rent: 9500,
    capacity: 1,
    available: 0,
    status: 'Approved',
  },
  {
    id: 4,
    name: 'Spacious shared room · 302',
    type: 'Shared room',
    rent: 4500,
    capacity: 3,
    available: 2,
    status: 'Pending review',
  },
]
const initialServices = [
  {
    id: 1,
    name: 'High-speed Wi-Fi',
    price: 500,
    unit: 'per person / month',
    status: 'Approved',
  },
  {
    id: 2,
    name: 'Daily meal plan',
    price: 3500,
    unit: 'per person / month',
    status: 'Approved',
  },
  {
    id: 3,
    name: 'Laundry service',
    price: 800,
    unit: 'per person / month',
    status: 'Pending review',
  },
]
const initialRequests = [
  {
    id: 1,
    name: 'Fahim Rahman',
    room: 'Campus twin room · 202',
    note: 'Student looking to move in next month. Would like to arrange a visit.',
    status: 'Pending',
  },
  {
    id: 2,
    name: 'Nusrat Jahan',
    room: 'Sunlit single room · 201',
    note: 'Interested in a quiet private room. Can we discuss utility costs?',
    status: 'Pending',
  },
  {
    id: 3,
    name: 'Samiul Islam',
    room: 'Balcony room · 301',
    note: 'Request received for a room visit.',
    status: 'Accepted',
  },
]
const tabs = [
  'Overview',
  'Property details',
  'Rooms',
  'Services',
  'Requests',
  'Live listings',
]
export default function App() {
  const [ownerUser, setOwnerUser] = useState<User | null>(null)
  const [tab, setTab] = useState('Overview')

  useEffect(() => {
    const unsubscribe = onAuth((u) => {
      setOwnerUser(u)
      if (u) {
        upsertUser(
          {
            uid: u.uid,
            displayName: u.displayName ?? '',
            email: u.email ?? '',
            photoURL: u.photoURL ?? '',
            provider: u.providerData[0]?.providerId ?? 'google.com',
          },
          'owner',
        ).catch((err) => {
          console.error('Failed to sync owner profile to Firestore:', err)
        })
      }
    })
    return unsubscribe
  }, [])
  const [rooms, setRooms] = useState(initialRooms)
  const [services, setServices] = useState(initialServices)
  const [requests, setRequests] = useState(initialRequests)
  const [notice, setNotice] = useState('')
  const [showRoom, setShowRoom] = useState(false)
  const [property, setProperty] = useState({
    name: 'Green Nest Student Hostel',
    kind: 'Hostel',
    contact: 'Demo manager',
    phone: '',
    email: '',
    address: 'Block C, Bashundhara R/A, Dhaka',
    description:
      'A welcoming student residence with furnished rooms, shared study spaces, and flexible meal plans.',
    totalRooms: 12,
    status: 'Approved',
  })
  const [draft, setDraft] = useState(property)
  function roomSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget
    const d = new FormData(form)
    const capacity = Number(d.get('capacity'))
    const available = Number(d.get('available'))
    if (available > capacity) {
      setNotice('Available seats cannot exceed the room capacity.')
      return
    }
    if (rooms.length >= property.totalRooms) {
      setNotice('Increase the property room count before adding another room.')
      return
    }
    setRooms((prev) => [
      ...prev,
      {
        id: Date.now(),
        name: String(d.get('name')).trim(),
        type: String(d.get('type')),
        rent: Number(d.get('rent')),
        capacity,
        available,
        status: 'Pending review',
      },
    ])
    form.reset()
    setShowRoom(false)
    setNotice('Room added to this demo and marked pending admin review.')
  }
  function serviceSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget
    const d = new FormData(form)
    setServices((prev) => [
      ...prev,
      {
        id: Date.now(),
        name: String(d.get('name')).trim(),
        price: Number(d.get('price')),
        unit: String(d.get('unit')),
        status: 'Pending review',
      },
    ])
    form.reset()
    setNotice('Service added to this demo and marked pending admin review.')
  }
  return (
    <div className="panel">
      <aside className="sidebar">
        <a className="brand" href="/">
          ⌂ FlatMate<span>BD</span>
        </a>
        <p className="workspace-label">OWNER WORKSPACE</p>
        <nav aria-label="Owner navigation">
          {tabs.map((t) => (
            <button
              key={t}
              aria-current={t === tab ? 'page' : undefined}
              onClick={() => {
                setTab(t)
                setNotice('')
              }}
            >
              {t}
              {t === 'Requests' && (
                <span>
                  {requests.filter((r) => r.status === 'Pending').length}
                </span>
              )}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <strong>{ownerUser ? ownerUser.email : property.name}</strong>
          <p>{ownerUser ? 'Owner · Signed in' : 'Property owner · Demo'}</p>
          {ownerUser ? (
            <button
              type="button"
              style={{
                marginTop: '10px',
                width: '100%',
                padding: '8px 12px',
                borderRadius: '7px',
                background: 'rgba(255, 255, 255, 0.14)',
                color: '#f1f6f2',
                fontSize: '0.82rem',
                fontWeight: 600,
              }}
              onClick={() => signOutUser()}
            >
              Sign out
            </button>
          ) : (
            <button
              type="button"
              style={{
                marginTop: '10px',
                width: '100%',
                padding: '8px 12px',
                borderRadius: '7px',
                background: '#b48634',
                color: '#fff',
                fontSize: '0.82rem',
                fontWeight: 600,
              }}
              onClick={() => signInWithGoogle()}
            >
              Sign in with Google
            </button>
          )}
        </div>
      </aside>
      <div className="workspace">
        <header>
          <span>Property management</span>
          <span className="demo-badge">Owner panel · Demo</span>
        </header>
        <main>
          <p className="eyebrow">YOUR PROPERTY, ALL IN ONE PLACE</p>
          <div className="title-row">
            <div>
              <h1>{tab === 'Overview' ? 'Welcome back, owner.' : tab}</h1>
              <p className="subtitle">
                {property.name} · {property.address}
              </p>
            </div>
            <button
              className="primary"
              onClick={() => {
                setTab('Rooms')
                setShowRoom(true)
                setNotice('')
              }}
            >
              + Add a room
            </button>
          </div>
          <p className="demo-note">
            Sample data for preview. Changes stay in this page until refresh;
            use Live listings to publish rooms to the connected admin and client
            apps.
          </p>
          {notice && (
            <p className="notice" role="status">
              {notice}
            </p>
          )}
          {(tab === 'Overview' || tab === 'Rooms') && (
            <div className="stats">
              <div>
                <span>Total property rooms</span>
                <strong>{property.totalRooms}</strong>
                <small>{rooms.length} listings created</small>
              </div>
              <div>
                <span>Available seats</span>
                <strong>{rooms.reduce((n, r) => n + r.available, 0)}</strong>
                <small>Across listed rooms</small>
              </div>
              <div>
                <span>Pending approvals</span>
                <strong>
                  {rooms.filter((r) => r.status === 'Pending review').length +
                    services.filter((s) => s.status === 'Pending review')
                      .length +
                    (property.status === 'Pending review' ? 1 : 0)}
                </strong>
                <small>Awaiting admin review</small>
              </div>
              <div>
                <span>New room requests</span>
                <strong>
                  {requests.filter((r) => r.status === 'Pending').length}
                </strong>
                <small>Ready for your response</small>
              </div>
            </div>
          )}
          {tab === 'Overview' && (
            <div className="overview-grid">
              <section className="card">
                <div className="section-title">
                  <h2>Your rooms at a glance</h2>
                  <button
                    className="text-button"
                    onClick={() => setTab('Rooms')}
                  >
                    View all rooms
                  </button>
                </div>
                {rooms.slice(0, 4).map((r) => (
                  <div className="list-row" key={r.id}>
                    <span className="room-icon">⌂</span>
                    <div>
                      <h3>{r.name}</h3>
                      <p>
                        {r.type} · {r.available} of {r.capacity} seats available
                      </p>
                    </div>
                    <strong>৳{r.rent.toLocaleString()}</strong>
                  </div>
                ))}
              </section>
              <section className="card accent">
                <p className="eyebrow">MAKE A GOOD FIRST IMPRESSION</p>
                <h2>A complete property profile builds confidence.</h2>
                <p>
                  Add your hostel name, address, room count, and facilities so
                  students know what to expect.
                </p>
                <button
                  className="primary"
                  onClick={() => setTab('Property details')}
                >
                  Manage property
                </button>
              </section>
            </div>
          )}
          {tab === 'Property details' && (
            <form
              className="card form"
              onSubmit={(e) => {
                e.preventDefault()
                if (draft.totalRooms < rooms.length) {
                  setNotice(
                    'Total rooms cannot be less than the number of room listings.',
                  )
                  return
                }
                setProperty({ ...draft, status: 'Pending review' })
                setDraft({ ...draft, status: 'Pending review' })
                setNotice(
                  'Property details saved locally and submitted for admin review.',
                )
              }}
            >
              <div className="section-title">
                <h2>Hostel or hotel information</h2>
                <span className="status">{property.status}</span>
              </div>
              <div className="form-grid">
                <label>
                  Property name
                  <input
                    required
                    pattern=".*\S.*"
                    maxLength={100}
                    value={draft.name}
                    onChange={(e) =>
                      setDraft({ ...draft, name: e.target.value })
                    }
                  />
                </label>
                <label>
                  Property type
                  <select
                    value={draft.kind}
                    onChange={(e) =>
                      setDraft({ ...draft, kind: e.target.value })
                    }
                  >
                    <option>Hostel</option>
                    <option>Hotel</option>
                    <option>Student residence</option>
                    <option>Shared apartment</option>
                  </select>
                </label>
                <label>
                  Manager / owner name
                  <input
                    required
                    value={draft.contact}
                    onChange={(e) =>
                      setDraft({ ...draft, contact: e.target.value })
                    }
                  />
                </label>
                <label>
                  Total rooms provided
                  <input
                    type="number"
                    min={rooms.length || 1}
                    max="10000"
                    required
                    value={draft.totalRooms}
                    onChange={(e) =>
                      setDraft({ ...draft, totalRooms: Number(e.target.value) })
                    }
                  />
                </label>
                <label>
                  Contact phone (optional)
                  <input
                    type="tel"
                    value={draft.phone}
                    onChange={(e) =>
                      setDraft({ ...draft, phone: e.target.value })
                    }
                  />
                </label>
                <label>
                  Contact email (optional)
                  <input
                    type="email"
                    value={draft.email}
                    onChange={(e) =>
                      setDraft({ ...draft, email: e.target.value })
                    }
                  />
                </label>
              </div>
              <label>
                Address / area
                <input
                  required
                  value={draft.address}
                  onChange={(e) =>
                    setDraft({ ...draft, address: e.target.value })
                  }
                />
              </label>
              <label>
                About your property
                <textarea
                  rows={4}
                  required
                  value={draft.description}
                  onChange={(e) =>
                    setDraft({ ...draft, description: e.target.value })
                  }
                />
              </label>
              <button className="primary">Save & submit for review</button>
            </form>
          )}
          {tab === 'Rooms' && (
            <>
              {showRoom && (
                <form className="card form" onSubmit={roomSubmit}>
                  <div className="section-title">
                    <h2>Add a room</h2>
                    <button
                      type="button"
                      className="text-button"
                      onClick={() => setShowRoom(false)}
                    >
                      Cancel
                    </button>
                  </div>
                  <div className="form-grid">
                    <label>
                      Room name / number
                      <input
                        name="name"
                        required
                        pattern=".*\S.*"
                        maxLength={100}
                        placeholder="e.g. Garden room · 401"
                      />
                    </label>
                    <label>
                      Room type
                      <select name="type">
                        <option>Single room</option>
                        <option>Shared room</option>
                        <option>Double room</option>
                      </select>
                    </label>
                    <label>
                      Monthly rent per seat (৳)
                      <input
                        type="number"
                        name="rent"
                        min="1"
                        max="1000000"
                        required
                      />
                    </label>
                    <label>
                      Total seats in room
                      <input
                        type="number"
                        name="capacity"
                        min="1"
                        max="50"
                        required
                      />
                    </label>
                    <label>
                      Currently available seats
                      <input
                        type="number"
                        name="available"
                        min="0"
                        max="50"
                        required
                      />
                    </label>
                  </div>
                  <button className="primary">Add room for review</button>
                </form>
              )}
              <div className="room-grid">
                {rooms.map((r, i) => (
                  <article className="card room-card" key={r.id}>
                    <div className={`room-visual tone-${i % 3}`}>
                      <span>ROOM {r.id < 10 ? `0${r.id}` : 'NEW'}</span>
                      <b>⌂</b>
                    </div>
                    <div className="room-body">
                      <span className="status">{r.status}</span>
                      <h2>{r.name}</h2>
                      <p>
                        {r.type} · {r.available} / {r.capacity} seats available
                      </p>
                      <p className="rent">
                        ৳{r.rent.toLocaleString()}
                        <small> / seat / month</small>
                      </p>
                      <label>
                        Update available seats
                        <input
                          aria-label={`Available seats for ${r.name}`}
                          type="number"
                          min="0"
                          max={r.capacity}
                          value={r.available}
                          onChange={(e) => {
                            const n = Number(e.target.value)
                            if (
                              Number.isInteger(n) &&
                              n >= 0 &&
                              n <= r.capacity
                            )
                              setRooms((prev) =>
                                prev.map((x) =>
                                  x.id === r.id
                                    ? {
                                        ...x,
                                        available: n,
                                        status: 'Pending review',
                                      }
                                    : x,
                                ),
                              )
                          }}
                        />
                      </label>
                    </div>
                  </article>
                ))}
              </div>
            </>
          )}
          {tab === 'Services' && (
            <div className="overview-grid">
              <section className="card">
                <h2>Services & facilities</h2>
                {services.map((s) => (
                  <div className="list-row" key={s.id}>
                    <div>
                      <h3>{s.name}</h3>
                      <p>
                        ৳{s.price.toLocaleString()} · {s.unit}
                      </p>
                    </div>
                    <span className="status">{s.status}</span>
                  </div>
                ))}
              </section>
              <form className="card form" onSubmit={serviceSubmit}>
                <h2>Add a service</h2>
                <label>
                  Service name
                  <input
                    name="name"
                    required
                    pattern=".*\S.*"
                    maxLength={80}
                    placeholder="e.g. Housekeeping"
                  />
                </label>
                <label>
                  Price (৳, use 0 for included)
                  <input
                    name="price"
                    type="number"
                    min="0"
                    max="1000000"
                    required
                  />
                </label>
                <label>
                  Billing basis
                  <select name="unit">
                    <option>per person / month</option>
                    <option>per room / month</option>
                    <option>per use</option>
                    <option>included in rent</option>
                  </select>
                </label>
                <button className="primary">Add service for review</button>
              </form>
            </div>
          )}
          {tab === 'Live listings' &&
            (ownerUser ? (
              <ListingPublisher
                key={ownerUser.uid}
                uid={ownerUser.uid}
                name={ownerUser.displayName || property.name}
                owner
              />
            ) : (
              <section className="card">
                <p>
                  Sign in with Google to publish and manage live room listings.
                </p>
              </section>
            ))}
          {tab === 'Requests' && (
            <section className="card">
              <h2>Student room requests</h2>
              <p>
                Accept or decline enquiries. Accepting does not reserve a seat
                or change room availability.
              </p>
              {requests.map((r) => (
                <article className="request-row" key={r.id}>
                  <div>
                    <h3>{r.name}</h3>
                    <p>
                      <strong>{r.room}</strong>
                    </p>
                    <p>{r.note}</p>
                  </div>
                  <div className="actions">
                    <span className="status">{r.status}</span>
                    {r.status === 'Pending' && (
                      <>
                        <button
                          className="primary"
                          onClick={() =>
                            setRequests((prev) =>
                              prev.map((x) =>
                                x.id === r.id
                                  ? { ...x, status: 'Accepted' }
                                  : x,
                              ),
                            )
                          }
                        >
                          Accept request
                        </button>
                        <button
                          className="secondary"
                          onClick={() =>
                            setRequests((prev) =>
                              prev.map((x) =>
                                x.id === r.id
                                  ? { ...x, status: 'Declined' }
                                  : x,
                              ),
                            )
                          }
                        >
                          Decline
                        </button>
                      </>
                    )}
                  </div>
                </article>
              ))}
            </section>
          )}
        </main>
        <footer>FlatMate BD · Owner workspace · Frontend demonstration</footer>
      </div>
    </div>
  )
}
