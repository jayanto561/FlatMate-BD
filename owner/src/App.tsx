import { PropertyWorkspace } from './features/PropertyWorkspace'
import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { onAuth, PanelAccount, upsertUser, type User } from '@shared'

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
  'Services',
  'Requests',
  'Live listings',
]
export default function App() {
  const [ownerUser, setOwnerUser] = useState<User | null>(null)
  const [tab, setTab] = useState('Overview')
  const [authLoading, setAuthLoading] = useState(true)

  useEffect(() => {
    const unsubscribe = onAuth((u) => {
      setOwnerUser(u)
      setAuthLoading(false)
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
  const [services, setServices] = useState(initialServices)
  const [requests, setRequests] = useState(initialRequests)
  const [notice, setNotice] = useState('')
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
      </aside>
      <div className="workspace">
        <header className="panel-topbar">
          <span>Property management</span>
          <PanelAccount user={ownerUser} role="Owner" loading={authLoading} />
        </header>
        <main>
          <p className="eyebrow">YOUR PROPERTY, ALL IN ONE PLACE</p>
          <div className="title-row">
            <div>
              <h1>{tab === 'Overview' ? 'Welcome back, owner.' : tab}</h1>
              <p className="subtitle">
                Manage your houses, room listings and apartments in one place.
              </p>
            </div>
            <button
              className="primary"
              onClick={() => {
                setTab('Property details')
                setNotice('')
              }}
            >
              Manage properties
            </button>
          </div>
          <p className="demo-note">
            Property details and Live listings are saved to your account.
            Services and Requests are sample demonstrations.
          </p>
          {notice && (
            <p className="notice" role="status">
              {notice}
            </p>
          )}
          {['Overview', 'Property details', 'Live listings'].includes(tab) &&
            (ownerUser ? (
              <PropertyWorkspace
                key={ownerUser.uid}
                uid={ownerUser.uid}
                name={ownerUser.displayName || 'Property owner'}
                view={tab}
                navigate={setTab}
              />
            ) : (
              <section className="card">
                <p>
                  Sign in with Google to manage your properties and publish room
                  or apartment listings.
                </p>
              </section>
            ))}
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
        <footer>FlatMate BD · Owner workspace</footer>
      </div>
    </div>
  )
}
