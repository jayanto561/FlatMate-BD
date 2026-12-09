import { PropertyWorkspace } from './features/PropertyWorkspace'
import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import {
  IdentityVerification,
  Inbox,
  NotificationsPanel,
  OwnerSeatRequests,
  onAuth,
  PanelAccount,
  upsertUser,
  type User,
} from '@shared'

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
const tabs = [
  'Overview',
  'Property details',
  'Services',
  'Requests',
  'Live listings',
  'Messages',
  'Notifications',
]
export default function App() {
  const [ownerUser, setOwnerUser] = useState<User | null>(null)
  const [tab, setTab] = useState('Overview')
  const [openConversation, setOpenConversation] = useState('')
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
            </button>
          ))}
        </nav>
      </aside>
      <div className="workspace">
        <header className="panel-topbar">
          <span>Property management</span>
          <PanelAccount
            user={ownerUser}
            role="Owner"
            loading={authLoading}
            emulatorLogin={import.meta.env.VITE_USE_EMULATORS === 'true'}
          />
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
            Services are a sample demonstration and are not saved. Requests are
            real seat requests from students.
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
          {tab === 'Messages' &&
            (ownerUser ? (
              <>
                <Inbox
                  uid={ownerUser.uid}
                  activeId={openConversation}
                  onOpen={setOpenConversation}
                />
                <OwnerSeatRequests uid={ownerUser.uid} />
                <IdentityVerification uid={ownerUser.uid} />
              </>
            ) : (
              <section className="card">
                <p>Sign in to see messages from students.</p>
              </section>
            ))}
          {tab === 'Notifications' &&
            (ownerUser ? (
              <NotificationsPanel
                uid={ownerUser.uid}
                labels={{
                  title: 'Notifications',
                  empty: 'No notifications yet.',
                  markRead: 'Mark as read',
                  unread: 'unread',
                }}
              />
            ) : null)}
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
          {tab === 'Requests' &&
            (ownerUser ? <OwnerSeatRequests uid={ownerUser.uid} /> : null)}
        </main>
        <footer>FlatMate BD · Owner workspace</footer>
      </div>
    </div>
  )
}
