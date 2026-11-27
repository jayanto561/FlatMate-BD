import { ClientLogin, ClientProfilePage } from './features/account/ClientLogin'
import type { ClientProfile } from './features/account/ClientLogin'
import { useState } from 'react'
import type { FormEvent } from 'react'
import {
  BrowserRouter,
  Link,
  NavLink,
  Route,
  Routes,
  useNavigate,
  useParams,
} from 'react-router-dom'
import {
  filterListings,
  initialListings,
  money,
  postTypes,
} from './features/listings/data'
import type { Listing, PostType } from './features/listings/data'

function RoomImage({ listing }: { listing: Listing }) {
  return (
    <div className="room-image">
      <img
        src={`https://images.unsplash.com/${listing.image}?auto=format&fit=crop&w=900&q=80`}
        alt="Illustrative bedroom interior"
        loading="lazy"
      />
      <span
        className={`post-tag ${listing.type === 'Roommate needed' ? 'purple' : listing.type === 'Sublet needed' ? 'amber' : ''}`}
      >
        {listing.type}
      </span>
    </div>
  )
}
function Card({ listing }: { listing: Listing }) {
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
            {listing.seats} {listing.seats === 1 ? 'seat' : 'seats'}
          </span>
        </div>
        <div className="price">
          <strong>৳{money(listing.rent)}</strong>
          <span> / month</span>
        </div>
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
            View room
          </Link>
        </div>
      </div>
    </article>
  )
}
function Feed({ listings }: { listings: Listing[] }) {
  const [query, setQuery] = useState('')
  const [type, setType] = useState('')
  const [maxRent, setMaxRent] = useState('')
  const [sort, setSort] = useState('recent')
  const filtered = filterListings(
    listings,
    query,
    type,
    Number(maxRent) || Infinity,
  )
  if (sort !== 'recent')
    filtered.sort((a, b) =>
      sort === 'low' ? a.rent - b.rent : b.rent - a.rent,
    )
  else filtered.reverse()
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
            <span>Sublets</span>
          </div>
        </div>
        <div className="hero-art" aria-hidden="true">
          <div className="window">
            <i />
            <i />
            <i />
            <i />
          </div>
          <div className="art-plant">✦</div>
          <div className="sofa">
            <i />
            <i />
          </div>
          <div className="rug" />
          <div className="art-note">
            A little space.
            <br />
            <strong>A fresh start.</strong>
          </div>
        </div>
      </section>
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
                <option value="recent">Newest first</option>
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
            explore <span>· Sample listings</span>
          </p>
          {filtered.length ? (
            <div className="room-grid">
              {filtered.map((p) => (
                <Card key={p.id} listing={p} />
              ))}
            </div>
          ) : (
            <div className="empty">
              <h3>No rooms match these filters</h3>
              <p>Try a different area or a higher budget.</p>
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
            <small>For roommate and sublet posts</small>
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
function PostForm({ add }: { add: (listing: Listing) => void }) {
  const navigate = useNavigate()
  const role = 'Student'
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const data = new FormData(e.currentTarget)
    add({
      id: crypto.randomUUID(),
      title: String(data.get('title')).trim(),
      area: String(data.get('area')).trim(),
      rent: Number(data.get('rent')),
      seats: Number(data.get('seats')),
      type: data.get('type') as PostType,
      author: String(data.get('author')).trim(),
      role,
      description: String(data.get('description')).trim(),
      amenities: ['Details to be confirmed'],
      status: 'pending',
      image: 'photo-1615874959474-d609969a20ed',
    })
    navigate('/submitted')
  }
  return (
    <section className="narrow">
      <p className="eyebrow">MAKE ROOM FOR SOMEONE NEW</p>
      <h1>Post your room</h1>
      <p className="intro">
        Find a roommate or share a sublet. Posts go through approval before
        appearing in the feed.
      </p>
      <form className="post-form" onSubmit={submit}>
        <label>
          Post type
          <select key={role} name="type">
            {['Roommate needed', 'Sublet needed'].map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </label>
        <label>
          Your name
          <input name="author" required maxLength={80} />
        </label>
        <label>
          Post title
          <input
            name="title"
            required
            maxLength={100}
            placeholder="e.g. One seat available in our shared flat"
          />
        </label>
        <label>
          Area and city
          <input
            name="area"
            required
            maxLength={100}
            placeholder="e.g. Dhanmondi, Dhaka"
          />
        </label>
        <div className="form-row">
          <label>
            Monthly rent per room / seat (৳)
            <input name="rent" type="number" min="1" max="1000000" required />
          </label>
          <label>
            Available seats
            <input
              name="seats"
              type="number"
              min="1"
              max="50"
              defaultValue="1"
              required
            />
          </label>
        </div>
        <label>
          Describe the room
          <input type="hidden" name="role" value={role} />
          <textarea
            name="description"
            rows={5}
            required
            minLength={20}
            maxLength={2000}
            placeholder="Mention facilities, shared costs, availability, and the kind of household you have."
          />
        </label>
        <p className="demo-note">
          Demo submission: kept only until this page is refreshed. No post is
          sent to a server.
        </p>
        <button className="button" type="submit">
          Submit for approval
        </button>
      </form>
    </section>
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
        <strong>৳{money(listing.rent)}</strong> / month
      </div>
      <p>{listing.description}</p>
      <div className="amenities">
        {listing.amenities.map((a) => (
          <span key={a}>{a}</span>
        ))}
      </div>
      <h2>Posted by {listing.author}</h2>
      <p>
        {listing.role} · {listing.seats} available{' '}
        {listing.seats === 1 ? 'seat' : 'seats'}
      </p>
      <p className="demo-note">
        This is a sample listing with an illustrative photo. Contact and room
        requests will be available when accounts are connected.
      </p>
    </section>
  )
}
export default function App() {
  const [listings, setListings] = useState(initialListings)
  const [clientProfile, setClientProfile] = useState<ClientProfile | null>(null)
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
          <NavLink to="/dashboard">Dashboard</NavLink>
        </nav>
        <div className="header-actions">
          <Link className="button header-post" to="/post">
            + Post a room
          </Link>
          <Link
            className="client-login"
            to={clientProfile ? '/profile' : '/login'}
          >
            {clientProfile ? 'My demo profile' : 'Client login'}
          </Link>
        </div>
      </header>
      <main id="main" tabIndex={-1}>
        <Routes>
          <Route
            path="/login"
            element={
              <ClientLogin
                profile={clientProfile}
                complete={setClientProfile}
              />
            }
          />
          <Route
            path="/profile"
            element={
              <ClientProfilePage
                profile={clientProfile}
                clear={() => setClientProfile(null)}
              />
            }
          />
          <Route path="/" element={<Feed listings={listings} />} />
          <Route path="/dashboard" element={<Feed listings={listings} />} />
          <Route
            path="/post"
            element={
              <PostForm add={(p) => setListings((prev) => [...prev, p])} />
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
                  In this demo, this submission stays pending locally. Admin
                  review will be connected through the backend. Refreshing
                  resets demo changes.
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
        <small>Frontend demo · Sample posts and illustrative photos</small>
      </footer>
    </BrowserRouter>
  )
}
