import { useEffect, useState } from 'react'
import livingRoomPhoto from './assets/hero/shared-living-room.jpg'
import bedroomPhoto from './assets/hero/cozy-bedroom.jpg'
import {
  MatchingProfile,
  apartmentSummary,
  smokingRequirementLabel,
  ListingPublisher,
  watchMatchProfile,
  watchMatchListings,
  rankListings,
} from '@shared'
import type { MatchListing, MatchProfile, MatchResult } from '@shared'
import { GoogleLoginPage } from './features/account/GoogleLoginPage'
import { UserMenu } from './features/account/UserMenu'
import { useAuthContext } from './features/account/AuthContext'
import {
  BrowserRouter,
  Link,
  NavLink,
  Route,
  Routes,
  useParams,
} from 'react-router-dom'
import { filterListings, money, postTypes } from './features/listings/data'
import type { Listing } from './features/listings/data'

function RoomImage({ listing }: { listing: Listing }) {
  return (
    <div className="room-image">
      <img
        src={`https://images.unsplash.com/${listing.image}?auto=format&fit=crop&w=900&q=80`}
        alt="Illustrative bedroom interior"
        loading="lazy"
      />
      <span
        className={`post-tag ${listing.type === 'Roommate needed' ? 'purple' : ''}`}
      >
        {listing.type}
      </span>
    </div>
  )
}
function Card({ listing, match }: { listing: Listing; match?: MatchResult }) {
  return (
    <article className="room-card">
      <Link to={`/rooms/${listing.id}`} aria-label={`View ${listing.title}`}>
        <RoomImage listing={listing} />
      </Link>
      <div className="card-content">
        <p className="location">{listing.area}</p>
        <h3>
          <Link to={`/rooms/${listing.id}`}>{listing.title}</Link>
        </h3>
        <div className="amenities">
          {listing.amenities.slice(0, 2).map((a) => (
            <span key={a}>{a}</span>
          ))}
          <span>
            {listing.rentalKind === 'apartment' && listing.apartment
              ? [
                  listing.apartment.bedrooms == null
                    ? ''
                    : `${listing.apartment.bedrooms} bedrooms`,
                  listing.apartment.bathrooms == null
                    ? ''
                    : `${listing.apartment.bathrooms} bathrooms`,
                ]
                  .filter(Boolean)
                  .join(' · ') || 'Apartment layout not provided'
              : `${listing.seats} ${listing.seats === 1 ? 'seat' : 'seats'}`}
          </span>
        </div>
        {listing.rentalKind === 'apartment' && listing.apartment && (
          <p className="apartment-summary">
            {[
              listing.apartment.rooms == null
                ? ''
                : `${listing.apartment.rooms} rooms`,
              listing.apartment.balconies == null
                ? ''
                : `${listing.apartment.balconies} balconies`,
              listing.apartment.areaSqft == null
                ? ''
                : `${listing.apartment.areaSqft} sq ft`,
            ]
              .filter(Boolean)
              .join(' · ')}
          </p>
        )}
        <div className="price">
          <strong>৳{money(listing.rent)}</strong>
          <span> / {listing.rentBasis || 'seat'} / month</span>
        </div>
        <p>
          Utilities:{' '}
          {listing.utilities == null
            ? 'Not provided'
            : `৳${money(listing.utilities)} / month`}{' '}
          · Deposit: ৳{money(listing.deposit ?? 0)}
        </p>
        {listing.role === 'Owner' && (
          <p>Smoking: {smokingRequirementLabel(listing.smokingRequirement)}</p>
        )}
        {match && (
          <div className="match-summary">
            <strong>
              {match.score === null
                ? 'Not enough preference data'
                : `${match.score}% preference alignment`}
            </strong>
            <p>
              {match.coverage}% of requested preference weight evaluated
              {match.mutual ? ' · Mutual match' : ''}
            </p>
            {match.reasons.map((r) => (
              <p key={r}>✓ {r}</p>
            ))}
            {match.differences.map((r) => (
              <p key={r}>{r}</p>
            ))}
            {match.unknown.length > 0 && (
              <details>
                <summary>Missing details ({match.unknown.length})</summary>
                {match.unknown.map((r) => (
                  <p key={r}>{r}</p>
                ))}
              </details>
            )}
          </div>
        )}
        <div className="card-footer">
          <span className="avatar">{listing.author.slice(0, 1)}</span>
          <div>
            <strong>{listing.author}</strong>
            <small>
              {listing.role === 'Owner'
                ? 'Hostel / property owner'
                : 'Student · Room sharer'}
            </small>
          </div>
          <Link to={`/rooms/${listing.id}`} className="details-link">
            {listing.rentalKind === 'apartment'
              ? 'View apartment'
              : 'View room'}
          </Link>
        </div>
      </div>
    </article>
  )
}
function Feed({
  listings,
  matches,
  matching = false,
  hasProfile = false,
  profileLoading = false,
}: {
  listings: Listing[]
  matches: MatchResult[]
  matching?: boolean
  hasProfile?: boolean
  profileLoading?: boolean
}) {
  const [query, setQuery] = useState('')
  const [type, setType] = useState('')
  const [maxRent, setMaxRent] = useState('')
  const [sort, setSort] = useState('recent')
  const visible = matching ? matches.map((m) => toDisplay(m.listing)) : listings
  const filtered = filterListings(
    visible,
    query,
    type,
    Number(maxRent) || Infinity,
  )
  if (sort !== 'recent')
    filtered.sort((a, b) =>
      sort === 'low' ? a.rent - b.rent : b.rent - a.rent,
    )
  return (
    <>
      <section className="hero">
        <div className="hero-copy">
          <p className="eyebrow">YOUR SPACE. YOUR PEOPLE.</p>
          <h1>
            Find a room.
            <br />
            Feel at home.
          </h1>
          <p>
            Rooms from local owners. Flatmates like you.
            <br />
            Find your next place, all in one community.
          </p>
          <div className="hero-chips">
            <span>Rooms for rent</span>
            <span>Roommates</span>
            <span>Apartments</span>
          </div>
        </div>
        <div className="hero-art" aria-hidden="true">
          <div className="hero-photo hero-photo-main">
            <img
              src={livingRoomPhoto}
              alt=""
              width="1200"
              height="675"
              fetchPriority="high"
            />
          </div>
          <div className="hero-photo hero-photo-secondary">
            <img src={bedroomPhoto} alt="" width="800" height="800" />
          </div>
          <div className="art-note">
            A little space.
            <br />
            <strong>A fresh start.</strong>
          </div>
        </div>
      </section>
      {matching && (
        <section className="matching-panel">
          <>
            <p>
              Scores describe preference alignment and do not guarantee
              compatibility. Monthly budgets include listed utilities; deposits
              are shown separately.
            </p>
            {profileLoading && (
              <p role="status">Loading your saved preferences…</p>
            )}
            {!profileLoading && !hasProfile && (
              <p>
                <Link to="/profile">Set up your matching profile</Link> to see
                recommendations.
              </p>
            )}
          </>
        </section>
      )}
      <section className="search-bar" aria-label="Search rooms">
        <label className="search-field">
          Where do you want to live?
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search area, room, or hostel"
          />
        </label>
        <label>
          Monthly budget
          <select value={maxRent} onChange={(e) => setMaxRent(e.target.value)}>
            <option value="">Any budget</option>
            <option value="5000">Up to ৳5,000</option>
            <option value="8000">Up to ৳8,000</option>
            <option value="10000">Up to ৳10,000</option>
          </select>
        </label>
        <label>
          Looking for
          <select value={type} onChange={(e) => setType(e.target.value)}>
            <option value="">All post types</option>
            {postTypes.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </label>
      </section>
      <div className="feed-layout">
        <section>
          <div className="section-heading">
            <div>
              <p className="eyebrow">FIND YOUR NEXT PLACE</p>
              <h2>Explore available rooms</h2>
            </div>
            <label className="sort-label">
              Sort by
              <select value={sort} onChange={(e) => setSort(e.target.value)}>
                <option value="recent">
                  {matching ? 'Best match' : 'Newest first'}
                </option>
                <option value="low">Rent: low to high</option>
                <option value="high">Rent: high to low</option>
              </select>
            </label>
          </div>
          <div className="filter-tabs" aria-label="Post type filters">
            {['', ...postTypes].map((t) => (
              <button
                key={t}
                aria-pressed={type === t}
                onClick={() => setType(t)}
              >
                {t || 'All posts'}
              </button>
            ))}
          </div>
          <p className="results" aria-live="polite">
            {filtered.length} {filtered.length === 1 ? 'place' : 'places'} to
            explore <span>· Live listings</span>
          </p>
          {matching &&
          (profileLoading || !hasProfile) ? null : filtered.length ? (
            <div className="room-grid">
              {filtered.map((p) => (
                <Card
                  key={p.id}
                  listing={p}
                  match={
                    matching
                      ? matches.find((m) => m.listing.id === p.id)
                      : undefined
                  }
                />
              ))}
            </div>
          ) : (
            <div className="empty">
              <h3>
                {matching
                  ? 'No listings meet your saved requirements and these filters'
                  : 'No rooms match these filters'}
              </h3>
              <p>
                {matching
                  ? 'Check your area, total monthly budget, eligibility and essential conditions. Listings with unknown utility costs or required details are excluded.'
                  : 'Try a different area or a higher budget.'}
              </p>
              {matching && (
                <p>
                  <Link to="/profile">Edit my preferences</Link>
                </p>
              )}
              <button
                onClick={() => {
                  setQuery('')
                  setType('')
                  setMaxRent('')
                }}
              >
                Clear filters
              </button>
            </div>
          )}
        </section>
        <aside className="feed-aside">
          <div className="share-card">
            <span className="little-house" aria-hidden="true">
              ⌂
            </span>
            <h2>
              Have a room.
              <br />
              Need a roommate?
            </h2>
            <p>Share your space with someone who makes it feel like home.</p>
            <Link className="button" to="/post">
              Post your room
            </Link>
            <small>For roommate posts</small>
          </div>
          <div className="owner-callout">
            <h3>Own a hostel or rental?</h3>
            <p>
              Manage your rooms and reach people looking for their next home.
            </p>
            <p>Manage your property in the separate owner app.</p>
          </div>
          <div className="tips">
            <h3>A good move starts here</h3>
            <p>
              Visit the room, discuss shared costs, and get to know the people
              before making a decision.
            </p>
          </div>
        </aside>
      </div>
    </>
  )
}
function Detail({ listings }: { listings: Listing[] }) {
  const { id } = useParams()
  const listing = listings.find((p) => p.id === id && p.status === 'approved')
  if (!listing)
    return (
      <div className="empty">
        <h1>Room unavailable</h1>
        <Link to="/">Browse available rooms</Link>
      </div>
    )
  return (
    <section className="narrow detail">
      <Link className="text-link" to="/">
        Back to all rooms
      </Link>
      <RoomImage listing={listing} />
      <p className="location">{listing.area}</p>
      <h1>{listing.title}</h1>
      <div className="price">
        <strong>৳{money(listing.rent)}</strong> / {listing.rentBasis || 'seat'}{' '}
        / month
      </div>
      <p>{listing.description}</p>
      {listing.role === 'Owner' && (
        <p>
          <strong>Tenant smoking requirement:</strong>{' '}
          {smokingRequirementLabel(listing.smokingRequirement)}
        </p>
      )}
      {listing.rentalKind === 'apartment' && listing.apartment && (
        <section aria-label="Apartment layout">
          <h2>Apartment details</h2>
          <p>{apartmentSummary(listing.apartment)}</p>
        </section>
      )}
      <div className="amenities">
        {listing.amenities.map((a) => (
          <span key={a}>{a}</span>
        ))}
      </div>
      <h2>Posted by {listing.author}</h2>
      <p>
        {listing.role} ·{' '}
        {listing.rentalKind === 'apartment'
          ? listing.seats
            ? 'Entire apartment available'
            : 'Apartment unavailable'
          : `${listing.seats} available ${listing.seats === 1 ? 'seat' : 'seats'}`}
      </p>
      <p className="demo-note">
        Photos are illustrative. Confirm availability and costs with the poster.
        Room enquiries are not connected yet.
      </p>
    </section>
  )
}
function toDisplay(l: MatchListing): Listing {
  return {
    id: l.id,
    title: l.title,
    area: l.area,
    rent: l.rent,
    utilities: l.utilities,
    deposit: l.deposit,
    rentBasis: l.rentBasis,
    rentalKind: l.rentalKind,
    smokingRequirement: l.smokingRequirement,
    apartment: l.apartment,
    type: l.type as Listing['type'],
    author: l.authorName,
    role: l.authorRole,
    seats: l.seats,
    description: `${l.description} Monthly utilities: ${l.utilities == null ? 'Not provided' : `৳${l.utilities}`}. Deposit: ৳${l.deposit}. Rent basis: per ${l.rentBasis}. Available from ${l.availableFrom || 'date unconfirmed'}${l.availableUntil ? ` until ${l.availableUntil}` : ''}.`,
    amenities: l.amenities,
    status: l.status,
    image: 'photo-1615874959474-d609969a20ed',
  }
}
export default function App() {
  const { user, loading } = useAuthContext()
  const [live, setLive] = useState<MatchListing[]>([])
  const [profile, setProfile] = useState<MatchProfile | null>(null)
  const [profileUid, setProfileUid] = useState('')
  const [error, setError] = useState('')
  const [feedLoading, setFeedLoading] = useState(true)
  useEffect(
    () =>
      watchMatchListings(
        'public',
        '',
        (l) => {
          setLive(l)
          setFeedLoading(false)
          setError('')
        },
        (e) => {
          setError(e.message)
          setFeedLoading(false)
        },
      ),
    [],
  )
  useEffect(() => {
    if (!user) return
    return watchMatchProfile(
      user.uid,
      (p) => {
        setProfile(p)
        setProfileUid(user.uid)
      },
      (e) => {
        setProfile(null)
        setProfileUid(user.uid)
        setError(e.message)
      },
    )
  }, [user])
  const activeProfile = user && profileUid === user.uid ? profile : null
  const source = live.filter(
    (listing) =>
      listing.status === 'approved' &&
      (listing.authorRole === 'Owner' ||
        (listing.authorRole === 'Student' &&
          listing.type === 'Roommate needed')),
  )
  const listings = source.map(toDisplay)
  const matches = activeProfile
    ? rankListings(activeProfile, source, user?.uid)
    : []
  const feed = (matching = false) => (
    <Feed
      key={
        matching
          ? `matches-${user?.uid ?? 'guest'}-${JSON.stringify(activeProfile)}`
          : 'all-listings'
      }
      profileLoading={
        matching && (loading || (!!user && profileUid !== user.uid))
      }
      listings={listings}
      matches={matches}
      matching={matching}
      hasProfile={!!activeProfile}
    />
  )
  return (
    <BrowserRouter>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <header className="site-header">
        <Link className="brand" to="/">
          <span className="brand-mark">⌂</span>FlatMate<span>BD</span>
        </Link>
        <nav aria-label="Main navigation">
          <NavLink to="/" end>
            Find a room
          </NavLink>
          <NavLink to="/matches">My matches</NavLink>
          <NavLink to="/profile">Preferences</NavLink>
        </nav>
        <div className="header-actions">
          <Link className="button header-post" to="/post">
            + Post a room
          </Link>
          {/* Show spinner while Firebase resolves auth state */}
          {loading ? (
            <span className="auth-loading" aria-label="Checking sign-in…" />
          ) : user ? (
            <UserMenu />
          ) : (
            <Link className="client-login" to="/login">
              Sign in
            </Link>
          )}
        </div>
      </header>
      <main id="main" tabIndex={-1}>
        {error && (
          <p className="matching-panel" role="alert">
            Unable to load data: {error}
          </p>
        )}
        {feedLoading && <p role="status">Loading approved rooms…</p>}
        <Routes>
          <Route path="/login" element={<GoogleLoginPage />} />
          <Route path="/" element={feed()} />
          <Route path="/dashboard" element={feed(true)} />
          <Route path="/matches" element={feed(true)} />
          <Route
            path="/profile"
            element={
              user ? (
                <>
                  <MatchingProfile key={user.uid} uid={user.uid} />
                  <section className="matching-panel">
                    <Link className="button primary" to="/matches">
                      View my matches
                    </Link>
                    <p>Save your preferences first to update these results.</p>
                  </section>
                </>
              ) : (
                <section className="matching-panel">
                  <h1>Your preferences</h1>
                  <Link to="/login">Sign in to save your matching profile</Link>
                </section>
              )
            }
          />
          <Route
            path="/post"
            element={
              user ? (
                <ListingPublisher
                  key={user.uid}
                  uid={user.uid}
                  name={user.displayName || 'Room sharer'}
                />
              ) : (
                <section className="matching-panel">
                  <Link to="/login">Sign in to publish a room</Link>
                </section>
              )
            }
          />
          <Route path="/rooms/:id" element={<Detail listings={listings} />} />
          <Route
            path="/submitted"
            element={
              <section className="narrow empty">
                <span className="success-mark">✓</span>
                <h1>Your post is awaiting approval</h1>
                <p>
                  Your submission is saved in Firestore and will appear after
                  admin approval.
                </p>
                <Link className="button" to="/">
                  Back to rooms
                </Link>
              </section>
            }
          />
          <Route
            path="*"
            element={
              <div className="empty">
                <h1>Page not found</h1>
                <Link to="/">Find a room</Link>
              </div>
            }
          />
        </Routes>
      </main>
      <footer>
        <Link className="brand" to="/">
          FlatMate<span>BD</span>
        </Link>
        <p>A place for you. People like you.</p>
        <small>FlatMate BD · Illustrative photos</small>
      </footer>
    </BrowserRouter>
  )
}
