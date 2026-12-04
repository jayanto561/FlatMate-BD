/**
 * UsersView – admin panel section that lists all registered users.
 *
 * Features:
 *  • Live fetch from Firestore `users` collection
 *  • Search by name or email
 *  • Filter by role and status
 *  • Click a row to expand user detail panel
 *  • Admin can change role (client / owner / admin) and status (active / suspended)
 *  • Admin can remove a user document
 */

import { useEffect, useState } from 'react'
import {
  fetchUsers,
  setUserStatus,
  setUserRole,
  removeUser,
  USER_PANEL_COLLECTIONS,
} from '@shared'
import type { UserProfile, UserPanel } from '@shared'

type UserRow = UserProfile & { id: string }

const PANEL_TABS: { key: UserPanel; label: string }[] = [
  { key: 'client', label: 'Client users' },
  { key: 'owner', label: 'Owner users' },
  { key: 'admin', label: 'Admin users' },
]

const ROLE_OPTIONS: UserProfile['role'][] = ['client', 'owner', 'admin']
const STATUS_OPTIONS: UserProfile['status'][] = ['active', 'suspended']

function formatDate(ts: unknown): string {
  if (!ts) return '—'
  // Firestore Timestamp has .toDate()
  const d =
    typeof (ts as { toDate?: () => Date }).toDate === 'function'
      ? (ts as { toDate: () => Date }).toDate()
      : new Date(ts as string)
  return d.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

function Avatar({ user }: { user: UserRow }) {
  if (user.photoURL) {
    return (
      <img
        className="u-avatar-img"
        src={user.photoURL}
        alt={user.displayName}
        referrerPolicy="no-referrer"
      />
    )
  }
  const initials = (user.displayName || user.email || '?')
    .split(' ')
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()
  return <span className="u-avatar-initials">{initials}</span>
}

export function UsersView() {
  const [panel, setPanel] = useState<UserPanel>('client')
  const [users, setUsers] = useState<UserRow[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState<string>('all')
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [selected, setSelected] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')

  async function load(targetPanel: UserPanel = panel) {
    setLoading(true)
    setError(null)
    try {
      const data = await fetchUsers(targetPanel)
      setUsers(data)
    } catch (e) {
      const detail = e instanceof Error ? e.message : String(e)
      setError(
        `Could not load users (${detail}). Check Firestore Database & rules in Firebase Console.`,
      )
      console.error(e)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    setSelected(null)
    setNotice('')
    load(panel)
  }, [panel])

  const filtered = users.filter((u) => {
    const q = search.trim().toLowerCase()
    const matchSearch =
      !q ||
      u.displayName.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q)
    const matchRole = roleFilter === 'all' || u.role === roleFilter
    const matchStatus = statusFilter === 'all' || u.status === statusFilter
    return matchSearch && matchRole && matchStatus
  })

  const activeUser = users.find((u) => u.id === selected)

  async function handleStatusChange(
    uid: string,
    status: UserProfile['status'],
  ) {
    setBusy(true)
    try {
      await setUserStatus(uid, status, panel)
      setUsers((prev) => prev.map((u) => (u.id === uid ? { ...u, status } : u)))
      setNotice(`Status updated to "${status}".`)
    } catch {
      setNotice('Failed to update status.')
    } finally {
      setBusy(false)
    }
  }

  async function handleRoleChange(uid: string, role: UserProfile['role']) {
    setBusy(true)
    try {
      await setUserRole(uid, role, panel)
      setUsers((prev) => prev.map((u) => (u.id === uid ? { ...u, role } : u)))
      setNotice(
        `Profile label updated to "${role}". Administrator access requires a trusted Firebase custom claim.`,
      )
    } catch {
      setNotice('Failed to update role.')
    } finally {
      setBusy(false)
    }
  }

  async function handleRemove(uid: string, name: string) {
    if (
      !confirm(
        `Remove user "${name}" from ${USER_PANEL_COLLECTIONS[panel]}? This cannot be undone.`,
      )
    )
      return
    setBusy(true)
    try {
      await removeUser(uid, panel)
      setUsers((prev) => prev.filter((u) => u.id !== uid))
      if (selected === uid) setSelected(null)
      setNotice(`User "${name}" removed.`)
    } catch {
      setNotice('Failed to remove user.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      {/* Panel collection switcher */}
      <div
        className="tabs"
        style={{ marginBottom: '18px' }}
        aria-label="User credential folders"
      >
        {PANEL_TABS.map((t) => (
          <button
            key={t.key}
            aria-pressed={panel === t.key}
            onClick={() => setPanel(t.key)}
          >
            {t.label} ({USER_PANEL_COLLECTIONS[t.key]})
          </button>
        ))}
      </div>

      {/* Stats row */}
      <div className="stats">
        <div>
          <span>Total users</span>
          <strong>{users.length}</strong>
          <small>Registered via Google</small>
        </div>
        <div>
          <span>Active</span>
          <strong>{users.filter((u) => u.status === 'active').length}</strong>
          <small>No restrictions</small>
        </div>
        <div>
          <span>Suspended</span>
          <strong>
            {users.filter((u) => u.status === 'suspended').length}
          </strong>
          <small>Access restricted</small>
        </div>
        <div>
          <span>Owners</span>
          <strong>{users.filter((u) => u.role === 'owner').length}</strong>
          <small>Can post listings</small>
        </div>
      </div>

      {notice && (
        <p className="notice" role="status">
          {notice}
        </p>
      )}

      {/* Users table card */}
      <section className="card">
        <div className="section-title">
          <h2>{PANEL_TABS.find((t) => t.key === panel)?.label ?? 'Users'}</h2>
          <div
            style={{
              display: 'flex',
              gap: '10px',
              alignItems: 'flex-end',
              flexWrap: 'wrap',
            }}
          >
            <label className="search-label">
              Search users
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Name or email"
              />
            </label>
            <button
              type="button"
              className="secondary"
              onClick={() => load(panel)}
              disabled={loading}
            >
              {loading ? 'Refreshing…' : 'Refresh'}
            </button>
          </div>
        </div>

        {/* Filters */}
        <div className="users-filters">
          <div className="filter-group">
            <span>Role</span>
            <div className="tabs">
              {['all', ...ROLE_OPTIONS].map((r) => (
                <button
                  key={r}
                  aria-pressed={roleFilter === r}
                  onClick={() => setRoleFilter(r)}
                >
                  {r === 'all' ? 'All roles' : r}
                </button>
              ))}
            </div>
          </div>
          <div className="filter-group">
            <span>Status</span>
            <div className="tabs">
              {['all', ...STATUS_OPTIONS].map((s) => (
                <button
                  key={s}
                  aria-pressed={statusFilter === s}
                  onClick={() => setStatusFilter(s)}
                >
                  {s === 'all' ? 'All statuses' : s}
                </button>
              ))}
            </div>
          </div>
        </div>

        <p className="count" aria-live="polite">
          {loading
            ? 'Loading…'
            : `${filtered.length} user${filtered.length !== 1 ? 's' : ''}`}
        </p>

        {error && <p className="u-error">{error}</p>}

        {!loading && !error && (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>User</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th>Joined</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={5}>
                      <div className="empty">No users match this filter.</div>
                    </td>
                  </tr>
                ) : (
                  filtered.map((u) => (
                    <tr
                      key={u.id}
                      className={selected === u.id ? 'row-selected' : ''}
                    >
                      <td>
                        <div className="u-cell">
                          <div className="u-avatar">
                            <Avatar user={u} />
                          </div>
                          <div>
                            <strong>{u.displayName || '—'}</strong>
                            <small>{u.email}</small>
                          </div>
                        </div>
                      </td>
                      <td>
                        <span className={`u-role u-role-${u.role}`}>
                          {u.role}
                        </span>
                      </td>
                      <td>
                        <span
                          className={`status ${u.status === 'active' ? 'approved' : 'rejected'}`}
                        >
                          {u.status}
                        </span>
                      </td>
                      <td>{formatDate(u.createdAt)}</td>
                      <td>
                        <button
                          className="secondary"
                          onClick={() =>
                            setSelected(selected === u.id ? null : u.id)
                          }
                        >
                          {selected === u.id ? 'Close' : 'Manage'}
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* User detail / action panel */}
      {activeUser && (
        <section
          className="card review-detail"
          aria-labelledby="user-detail-heading"
        >
          <div className="section-title">
            <h2 id="user-detail-heading" tabIndex={-1}>
              <div className="u-avatar u-avatar-lg">
                <Avatar user={activeUser} />
              </div>
              {activeUser.displayName || activeUser.email}
            </h2>
            <button className="text-button" onClick={() => setSelected(null)}>
              Close
            </button>
          </div>

          {/* Info grid */}
          <div className="u-detail-grid">
            <div className="u-detail-item">
              <span>Email</span>
              <strong>{activeUser.email}</strong>
            </div>
            <div className="u-detail-item">
              <span>UID</span>
              <strong className="u-uid">{activeUser.uid}</strong>
            </div>
            <div className="u-detail-item">
              <span>Provider</span>
              <strong>{activeUser.provider}</strong>
            </div>
            <div className="u-detail-item">
              <span>Joined</span>
              <strong>{formatDate(activeUser.createdAt)}</strong>
            </div>
            <div className="u-detail-item">
              <span>Last login</span>
              <strong>{formatDate(activeUser.lastLoginAt)}</strong>
            </div>
            <div className="u-detail-item">
              <span>Current role</span>
              <strong>{activeUser.role}</strong>
            </div>
            <div className="u-detail-item">
              <span>Current status</span>
              <strong>{activeUser.status}</strong>
            </div>
          </div>

          {/* Admin actions */}
          <div className="u-actions-section">
            <h3>Change profile role label</h3>
            <p>
              This changes the profile label only. Admin access is granted
              through Firebase custom claims using a trusted server.
            </p>
            <div className="u-action-row">
              {ROLE_OPTIONS.map((r) => (
                <button
                  key={r}
                  className={activeUser.role === r ? 'primary' : 'secondary'}
                  disabled={busy || activeUser.role === r}
                  onClick={() => handleRoleChange(activeUser.id, r)}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>

          <div className="u-actions-section">
            <h3>Change status</h3>
            <div className="u-action-row">
              <button
                className={
                  activeUser.status === 'active' ? 'primary' : 'secondary'
                }
                disabled={busy || activeUser.status === 'active'}
                onClick={() => handleStatusChange(activeUser.id, 'active')}
              >
                Set active
              </button>
              <button
                className={
                  activeUser.status === 'suspended' ? 'danger' : 'secondary'
                }
                disabled={busy || activeUser.status === 'suspended'}
                onClick={() => handleStatusChange(activeUser.id, 'suspended')}
              >
                Suspend user
              </button>
            </div>
          </div>

          <div className="u-actions-section u-danger-zone">
            <h3>Danger zone</h3>
            <p>
              Removing a user deletes their platform profile only. Their Google
              account and login are unaffected.
            </p>
            <button
              className="danger"
              disabled={busy}
              onClick={() =>
                handleRemove(
                  activeUser.id,
                  activeUser.displayName || activeUser.email,
                )
              }
            >
              Remove user from platform
            </button>
          </div>
        </section>
      )}
    </>
  )
}
