import { useEffect, useState } from 'react'
import {
  onAuth,
  MatchingReview,
  signOutUser,
  upsertUser,
  type User,
} from '@shared'
import { UsersView } from './features/UsersView'
import { AdminLoginPage } from './features/AdminLoginPage'

type Submission = {
  id: number
  title: string
  category: string
  submittedBy: string
  location: string
  details: string
  status: 'Pending' | 'Approved' | 'Rejected'
  reason?: string
}
const initial: Submission[] = [
  {
    id: 1,
    title: 'Green Nest Student Hostel',
    category: 'Property',
    submittedBy: 'Green Nest owner',
    location: 'Bashundhara R/A, Dhaka',
    details:
      'Student hostel with 12 rooms. Furnished accommodation, shared study spaces, and optional meal plans. Property profile awaiting review.',
    status: 'Pending',
  },
  {
    id: 2,
    title: 'Spacious shared room · 302',
    category: 'Room',
    submittedBy: 'Green Nest Student Hostel',
    location: 'Bashundhara R/A, Dhaka',
    details:
      'Shared room with 3 seats, 2 currently available. Rent: ৳4,500 per seat per month. Owner-submitted room listing.',
    status: 'Pending',
  },
  {
    id: 3,
    title: 'Laundry service',
    category: 'Service',
    submittedBy: 'Green Nest Student Hostel',
    location: 'Bashundhara R/A, Dhaka',
    details:
      'Optional laundry service at ৳800 per person per month. Service terms should be checked before approval.',
    status: 'Pending',
  },
  {
    id: 4,
    title: 'Looking for a roommate near campus',
    category: 'Roommate post',
    submittedBy: 'Fahim Ahmed',
    location: 'Bashundhara R/A, Dhaka',
    details:
      'One seat in an existing shared flat. Rent: ৳6,200 monthly. Student looking for a considerate roommate.',
    status: 'Pending',
  },
  {
    id: 5,
    title: 'Private room available for sublet',
    category: 'Sublet post',
    submittedBy: 'Sadia Islam',
    location: 'Dhanmondi, Dhaka',
    details:
      'Private room in an occupied flat. Rent: ৳9,000 per month. Availability and shared utilities require confirmation.',
    status: 'Pending',
  },
  {
    id: 6,
    title: 'Campus Corner Hostel',
    category: 'Property',
    submittedBy: 'Campus Corner owner',
    location: 'Savar, Dhaka',
    details:
      'Budget student hostel with 18 rooms and shared kitchen facilities.',
    status: 'Pending',
  },
  {
    id: 7,
    title: 'Sunlit single room · 201',
    category: 'Room',
    submittedBy: 'Green Nest Student Hostel',
    location: 'Bashundhara R/A, Dhaka',
    details: 'Single room, one available seat, rent ৳8,500 per month.',
    status: 'Approved',
  },
  {
    id: 8,
    title: 'High-speed Wi-Fi',
    category: 'Service',
    submittedBy: 'Green Nest Student Hostel',
    location: 'Bashundhara R/A, Dhaka',
    details: 'Shared internet access, ৳500 per person per month.',
    status: 'Approved',
  },
  {
    id: 9,
    title: 'Incomplete room listing',
    category: 'Room',
    submittedBy: 'Sample property owner',
    location: 'Mirpur, Dhaka',
    details: 'Room listing submitted without rent and capacity information.',
    status: 'Rejected',
    reason:
      'Please add rent, seat capacity, and availability before resubmitting.',
  },
]
export default function App() {
  const [adminUser, setAdminUser] = useState<User | null>(null)
  const [authLoading, setAuthLoading] = useState(true)
  const [authError, setAuthError] = useState<string | null>(null)

  const [records, setRecords] = useState(initial)
  const [view, setView] = useState('All submissions')
  const [status, setStatus] = useState('Pending')
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState<number | null>(null)
  const [reason, setReason] = useState('')
  const [message, setMessage] = useState('')
  const [audit, setAudit] = useState<string[]>([])

  useEffect(() => {
    const unsubscribe = onAuth(async (u) => {
      if (!u) {
        setAdminUser(null)
        setAuthLoading(false)
        return
      }

      try {
        const token = await u.getIdTokenResult(true)
        if (token.claims.admin !== true) {
          await signOutUser()
          setAdminUser(null)
          setAuthError(
            'Access denied. An administrator must grant your account the admin custom claim.',
          )
        } else {
          await upsertUser(
            {
              uid: u.uid,
              displayName: u.displayName ?? 'Admin',
              email: u.email ?? '',
              photoURL: u.photoURL ?? '',
              provider: u.providerData[0]?.providerId ?? 'password',
              role: 'admin',
            },
            'admin',
          )
          setAuthError(null)
          setAdminUser(u)
        }
      } catch (err) {
        console.error('Admin verification failed:', err)
        setAdminUser(null)
        setAuthError('Unable to verify admin access. Please sign in again.')
      } finally {
        setAuthLoading(false)
      }
    })
    return unsubscribe
  }, [])
  const categories = [
    'Live listings',
    'All submissions',
    'Property',
    'Room',
    'Service',
    'Roommate post',
    'Sublet post',
  ]
  const rows = records.filter(
    (r) =>
      (view === 'All submissions' || r.category === view) &&
      r.status === status &&
      `${r.title} ${r.submittedBy} ${r.location}`
        .toLowerCase()
        .includes(search.trim().toLowerCase()),
  )
  const active = records.find((r) => r.id === selected)
  function review(next: 'Approved' | 'Rejected') {
    if (!active) return
    if (next === 'Rejected' && !reason.trim()) {
      setMessage('Enter a reason so the submitter knows what to change.')
      return
    }
    setRecords((prev) =>
      prev.map((r) =>
        r.id === active.id
          ? {
              ...r,
              status: next,
              reason: next === 'Rejected' ? reason.trim() : undefined,
            }
          : r,
      ),
    )
    setAudit((prev) => [
      `${next}: ${active.title}${next === 'Rejected' ? ` — ${reason.trim()}` : ''}`,
      ...prev,
    ])
    setMessage(`${active.title} ${next.toLowerCase()} in this demo.`)
    setSelected(null)
    setReason('')
  }

  if (authLoading) {
    return (
      <div className="admin-login-shell">
        <div className="admin-login-card admin-login-loading">
          <p>Checking administrator session…</p>
        </div>
      </div>
    )
  }

  if (!adminUser) {
    return <AdminLoginPage externalError={authError} />
  }

  return (
    <div className="panel">
      <aside className="sidebar">
        <a className="brand" href="/">
          ⌂ FlatMate<span>BD</span>
        </a>
        <p className="workspace-label">SUPER ADMIN WORKSPACE</p>
        <nav aria-label="Admin navigation">
          {categories.map((c) => (
            <button
              key={c}
              aria-current={view === c ? 'page' : undefined}
              onClick={() => {
                setView(c)
                setSelected(null)
                setMessage('')
              }}
            >
              {c}
              <span>
                {
                  records.filter(
                    (r) =>
                      r.status === 'Pending' &&
                      (c === 'All submissions' || r.category === c),
                  ).length
                }
              </span>
            </button>
          ))}
          <button
            aria-current={view === 'Users' ? 'page' : undefined}
            onClick={() => {
              setView('Users')
              setSelected(null)
              setMessage('')
            }}
          >
            Users
          </button>
          <button
            aria-current={view === 'Activity' ? 'page' : undefined}
            onClick={() => {
              setView('Activity')
              setSelected(null)
            }}
          >
            Review activity
          </button>
        </nav>
        <div className="sidebar-bottom">
          <strong>{adminUser.email}</strong>
          <p>Super admin · Authenticated</p>
          <button
            type="button"
            className="admin-signout-btn"
            onClick={() => signOutUser()}
          >
            Sign out
          </button>
        </div>
      </aside>
      <div className="workspace">
        <header>
          <span>Platform moderation</span>
          <span className="demo-badge">Admin panel · Live</span>
        </header>
        <main>
          <p className="eyebrow">KEEP YOUR COMMUNITY IN GOOD HANDS</p>
          <h1>
            {view === 'Activity'
              ? 'Review activity'
              : view === 'Users'
                ? 'Users'
                : 'Review & approve'}
          </h1>
          <p className="subtitle">
            {view === 'Users'
              ? 'All registered users who signed in through Google. Manage roles, status, and accounts.'
              : 'Manage properties, rooms, services, and community posts before publication.'}
          </p>
          <p className="demo-note">
            Submissions queue uses sample data. The Users section reads live
            data from Firestore. Live listings is the connected room review
            queue.
          </p>
          {view === 'Live listings' ? (
            <MatchingReview key={adminUser.uid} uid={adminUser.uid} />
          ) : view === 'Users' ? (
            <UsersView />
          ) : (
            <>
              <div className="stats">
                {' '}
                <div>
                  <span>Awaiting review</span>
                  <strong>
                    {records.filter((r) => r.status === 'Pending').length}
                  </strong>
                  <small>Across all submission types</small>
                </div>
                <div>
                  <span>Approved</span>
                  <strong>
                    {records.filter((r) => r.status === 'Approved').length}
                  </strong>
                  <small>Demo publication decisions</small>
                </div>
                <div>
                  <span>Rejected</span>
                  <strong>
                    {records.filter((r) => r.status === 'Rejected').length}
                  </strong>
                  <small>Changes requested</small>
                </div>
                <div>
                  <span>Total submissions</span>
                  <strong>{records.length}</strong>
                  <small>Sample queue</small>
                </div>
              </div>
              {message && (
                <p className="notice" role="status">
                  {message}
                </p>
              )}
              {view === 'Activity' ? (
                <section className="card">
                  <h2>Actions in this session</h2>
                  <p>
                    This local history is a preview, not a server audit log.
                  </p>
                  {audit.length ? (
                    audit.map((a, i) => (
                      <p className="list-row" key={`${i}-${a}`}>
                        {a}
                      </p>
                    ))
                  ) : (
                    <div className="empty">
                      Approve or reject a submission to see review activity
                      here.
                    </div>
                  )}
                </section>
              ) : (
                <>
                  <section className="card">
                    <div className="section-title">
                      <h2>{view}</h2>
                      <label className="search-label">
                        Search submissions
                        <input
                          value={search}
                          onChange={(e) => setSearch(e.target.value)}
                          placeholder="Name, property, or area"
                        />
                      </label>
                    </div>
                    <div className="tabs">
                      {['Pending', 'Approved', 'Rejected'].map((s) => (
                        <button
                          key={s}
                          aria-pressed={status === s}
                          onClick={() => {
                            setStatus(s)
                            setSelected(null)
                          }}
                        >
                          {s}
                        </button>
                      ))}
                    </div>
                    <p className="count" aria-live="polite">
                      {rows.length} submissions
                    </p>
                    <div className="table-wrap">
                      <table>
                        <thead>
                          <tr>
                            <th>Submission</th>
                            <th>Submitted by</th>
                            <th>Status</th>
                            <th>Action</th>
                          </tr>
                        </thead>
                        <tbody>
                          {rows.map((r) => (
                            <tr key={r.id}>
                              <td>
                                <span className="category">{r.category}</span>
                                <strong>{r.title}</strong>
                                <small>{r.location}</small>
                              </td>
                              <td>{r.submittedBy}</td>
                              <td>
                                <span
                                  className={`status ${r.status.toLowerCase()}`}
                                >
                                  {r.status}
                                </span>
                              </td>
                              <td>
                                <button
                                  className="secondary"
                                  onClick={() => {
                                    setSelected(r.id)
                                    setReason('')
                                    setMessage('')
                                    requestAnimationFrame(() =>
                                      document
                                        .getElementById('review-heading')
                                        ?.focus(),
                                    )
                                  }}
                                >
                                  {r.status === 'Pending'
                                    ? 'Review'
                                    : 'View details'}
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    {!rows.length && (
                      <div className="empty">
                        No submissions match this view. Try another status or
                        search.
                      </div>
                    )}
                  </section>
                  {active && (
                    <section
                      className="card review-detail"
                      aria-labelledby="review-heading"
                    >
                      <div className="section-title">
                        <h2 id="review-heading" tabIndex={-1}>
                          {active.title}
                        </h2>
                        <button
                          className="text-button"
                          onClick={() => setSelected(null)}
                        >
                          Close details
                        </button>
                      </div>
                      <span className="category">{active.category}</span>
                      <p>
                        {active.submittedBy} · {active.location}
                      </p>
                      <p className="description">{active.details}</p>
                      {active.reason && (
                        <p className="notice">
                          Rejection reason: {active.reason}
                        </p>
                      )}
                      {active.status === 'Pending' && (
                        <>
                          <label>
                            Reason for rejection (required only when rejecting)
                            <textarea
                              rows={3}
                              maxLength={1000}
                              value={reason}
                              onChange={(e) => setReason(e.target.value)}
                              placeholder="Explain what should be corrected."
                            />
                          </label>
                          <div className="actions">
                            <button
                              className="primary"
                              onClick={() => review('Approved')}
                            >
                              Approve submission
                            </button>
                            <button
                              className="danger"
                              onClick={() => review('Rejected')}
                            >
                              Reject with reason
                            </button>
                          </div>
                        </>
                      )}
                    </section>
                  )}
                </>
              )}
            </>
          )}
        </main>
        <footer>
          FlatMate BD · Super admin workspace · Frontend demonstration
        </footer>
      </div>
    </div>
  )
}
