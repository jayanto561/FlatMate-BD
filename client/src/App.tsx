import { useEffect, useState, type ReactNode } from 'react'
import livingRoomPhoto from './assets/hero/shared-living-room.jpg'
import bedroomPhoto from './assets/hero/cozy-bedroom.jpg'
import {
  MatchingProfile,
  ListingPublisher,
  MATCHING_LABELS_BN,
  MATCHING_LABELS_EN,
  watchMatchProfile,
  watchMatchListings,
  rankListings,
} from '@shared'
import type {
  ApartmentDetails,
  MatchListing,
  MatchProfile,
  MatchResult,
  SmokingRequirement,
} from '@shared'
import { GoogleLoginPage } from './features/account/GoogleLoginPage'
import { UserMenu } from './features/account/UserMenu'
import { useAuthContext } from './features/account/AuthContext'
import { ContactPoster } from './features/messaging/ContactPoster'
import { NotificationsPage } from './features/messaging/NotificationsPage'
import { LanguageSwitcher } from './features/i18n/LanguageSwitcher'
import { Trans, useTranslation } from 'react-i18next'
import type { TFunction } from 'i18next'
import { MessagesPage } from './features/messaging/MessagesPage'
import {
  BrowserRouter,
  Link,
  NavLink,
  Route,
  Routes,
  useParams,
} from 'react-router-dom'
import {
  filterListings,
  genericRoomPhoto,
  money,
  postTypes,
} from './features/listings/data'
import type { Listing } from './features/listings/data'
import {
  ListingNearby,
  NEAR_UNIVERSITY_KM,
  isNearUniversity,
  useUniversities,
} from './features/location/ListingNearby'

/**
 * Stored values (post type, rent basis, poster role) stay in English because they are saved in
 * Firestore and used as filter keys. Only the text shown for them is translated.
 */
const POST_TYPE_KEYS: Record<string, string> = {
  'Room for rent': 'postType.room',
  'Apartment for rent': 'postType.apartment',
  'Roommate needed': 'postType.roommate',
}
const BASIS_KEYS: Record<string, string> = {
  seat: 'basis.seat',
  room: 'basis.room',
  apartment: 'basis.apartment',
}
const stored = (t: TFunction, keys: Record<string, string>, value: string) =>
  keys[value] ? t(keys[value]) : value
const postTypeLabel = (t: TFunction, type: string) =>
  stored(t, POST_TYPE_KEYS, type)
const basisLabel = (t: TFunction, basis?: string) =>
  stored(t, BASIS_KEYS, basis || 'seat')
const smokingLabel = (t: TFunction, value?: SmokingRequirement) =>
  t(`smokingRequirement.${value ?? 'any'}`)

/** Same wording as the shared `apartmentSummary`, in the chosen language. */
function apartmentText(t: TFunction, a: ApartmentDetails) {
  const count = (v: number | null, key: string) =>
    v == null ? t(`apt.${key}Missing`) : t(`apt.${key}`, { n: v })
  const yesNo = (v: boolean | null) =>
    v == null ? t('common.notProvided') : v ? t('common.yes') : t('common.no')
  return [
    count(a.rooms, 'rooms'),
    count(a.bedrooms, 'bedrooms'),
    count(a.bathrooms, 'bathrooms'),
    count(a.balconies, 'balconies'),
    count(a.kitchens, 'kitchens'),
    count(a.areaSqft, 'sqft'),
    a.floor == null
      ? t('apt.floorMissing')
      : a.floor === 0
        ? t('apt.groundFloor')
        : t('apt.floor', { n: a.floor }),
    t('apt.living', { value: yesNo(a.livingRoom) }),
    t('apt.dining', { value: yesNo(a.diningRoom) }),
  ].join(' · ')
}

function RoomImage({ listing }: { listing: Listing }) {
  const { t } = useTranslation()
  const ownPhoto = listing.photos?.[0]
  return (
    <div className="room-image">
      {ownPhoto ? (
        <img
          src={ownPhoto}
          alt={t('card.photoAlt', { title: listing.title })}
          loading="lazy"
        />
      ) : (
        <img
          src={`https://images.unsplash.com/${listing.image}?auto=format&fit=crop&w=900&q=80`}
          alt={t('card.genericAlt')}
          loading="lazy"
        />
      )}
      <span
        className={`post-tag ${listing.type === 'Roommate needed' ? 'purple' : ''}`}
      >
        {postTypeLabel(t, listing.type)}
      </span>
    </div>
  )
}
function Card({ listing, match }: { listing: Listing; match?: MatchResult }) {
  const { t } = useTranslation()
  return (
    <article className="room-card">
      <Link
        to={`/rooms/${listing.id}`}
        aria-label={t('card.viewAria', { title: listing.title })}
      >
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
                    : t('apt.bedrooms', { n: listing.apartment.bedrooms }),
                  listing.apartment.bathrooms == null
                    ? ''
                    : t('apt.bathrooms', { n: listing.apartment.bathrooms }),
                ]
                  .filter(Boolean)
                  .join(' · ') || t('card.layoutMissing')
              : t('card.seats', { count: listing.seats })}
          </span>
        </div>
        {listing.rentalKind === 'apartment' && listing.apartment && (
          <p className="apartment-summary">
            {[
              listing.apartment.rooms == null
                ? ''
                : t('apt.rooms', { n: listing.apartment.rooms }),
              listing.apartment.balconies == null
                ? ''
                : t('apt.balconies', { n: listing.apartment.balconies }),
              listing.apartment.areaSqft == null
                ? ''
                : t('apt.sqft', { n: listing.apartment.areaSqft }),
            ]
              .filter(Boolean)
              .join(' · ')}
          </p>
        )}
        <div className="price">
          <strong>৳{money(listing.rent)}</strong>
          <span>
            {' '}
            {t('card.priceSuffix', { basis: basisLabel(t, listing.rentBasis) })}
          </span>
        </div>
        <p>
          {t('card.costs', {
            utilities:
              listing.utilities == null
                ? t('common.notProvided')
                : t('card.perMonth', { amount: money(listing.utilities) }),
            deposit: money(listing.deposit ?? 0),
          })}
        </p>
        {listing.role === 'Owner' && (
          <p>
            {t('card.smoking', {
              value: smokingLabel(t, listing.smokingRequirement),
            })}
          </p>
        )}
        {match && (
          <div className="match-summary">
            <strong>
              {match.score === null
                ? t('match.notEnough')
                : t('match.alignment', { score: match.score })}
            </strong>
            <p>
              {t('match.coverage', { coverage: match.coverage })}
              {match.mutual ? ` · ${t('match.mutual')}` : ''}
            </p>
            {match.reasons.map((r) => (
              <p key={r}>✓ {r}</p>
            ))}
            {match.differences.map((r) => (
              <p key={r}>{r}</p>
            ))}
            {match.unknown.length > 0 && (
              <details>
                <summary>
                  {t('match.missing', { n: match.unknown.length })}
                </summary>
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
                ? t('card.ownerRole')
                : t('card.studentRole')}
            </small>
          </div>
          <Link to={`/rooms/${listing.id}`} className="details-link">
            {listing.rentalKind === 'apartment'
              ? t('card.viewApartment')
              : t('card.viewRoom')}
          </Link>
        </div>
      </div>
    </article>
  )
}
/** How many cards the feed adds each time. All approved posts are still loaded live. */
const FEED_PAGE_SIZE = 12

function Feed({
  universityFilter,
  listings,
  matches,
  matching = false,
  hasProfile = false,
  profileLoading = false,
}: {
  universityFilter?: ReactNode
  listings: Listing[]
  matches: MatchResult[]
  matching?: boolean
  hasProfile?: boolean
  profileLoading?: boolean
}) {
  const { t } = useTranslation()
  const [query, setQuery] = useState('')
  const [type, setType] = useState('')
  const [maxRent, setMaxRent] = useState('')
  const [sort, setSort] = useState('recent')
  const [paging, setPaging] = useState({ key: '', pages: 1 })
  const visible = matching
    ? matches.map((m) => toDisplay(m.listing, t))
    : listings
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
  // Cards are shown a page at a time; changing any filter starts again from the first page.
  const filterKey = [query, type, maxRent, sort, matching].join('|')
  const pages = paging.key === filterKey ? paging.pages : 1
  const shown = filtered.slice(0, pages * FEED_PAGE_SIZE)
  return (
    <>
      <section className="hero">
        <div className="hero-copy">
          <p className="eyebrow">{t('hero.eyebrow')}</p>
          <h1>
            {t('hero.title1')}
            <br />
            {t('hero.title2')}
          </h1>
          <p>
            {t('hero.lead1')}
            <br />
            {t('hero.lead2')}
          </p>
          <div className="hero-chips">
            <span>{t('hero.chipRooms')}</span>
            <span>{t('hero.chipRoommates')}</span>
            <span>{t('hero.chipApartments')}</span>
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
            {t('hero.note1')}
            <br />
            <strong>{t('hero.note2')}</strong>
          </div>
        </div>
      </section>
      <section className="search-bar" aria-label={t('search.region')}>
        <label className="search-field">
          {t('search.where')}
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('search.placeholder')}
          />
        </label>
        <label>
          {t('search.budget')}
          <select value={maxRent} onChange={(e) => setMaxRent(e.target.value)}>
            <option value="">{t('search.anyBudget')}</option>
            <option value="5000">
              {t('search.upTo', { amount: '5,000' })}
            </option>
            <option value="8000">
              {t('search.upTo', { amount: '8,000' })}
            </option>
            <option value="10000">
              {t('search.upTo', { amount: '10,000' })}
            </option>
          </select>
        </label>
        <label>
          {t('search.lookingFor')}
          <select value={type} onChange={(e) => setType(e.target.value)}>
            <option value="">{t('search.allTypes')}</option>
            {postTypes.map((pt) => (
              <option key={pt} value={pt}>
                {postTypeLabel(t, pt)}
              </option>
            ))}
          </select>
        </label>
      </section>
      {matching && (
        <section className="matching-panel">
          <>
            <p>{t('match.disclaimer')}</p>
            {profileLoading && <p role="status">{t('match.loadingProfile')}</p>}
            {!profileLoading && !hasProfile && (
              <p>
                <Trans
                  i18nKey="match.setup"
                  components={{ lnk: <Link to="/profile" /> }}
                />
              </p>
            )}
          </>
        </section>
      )}
      <div className="feed-layout">
        <section>
          {universityFilter}
          <div className="section-heading">
            <div>
              <p className="eyebrow">{t('feed.eyebrow')}</p>
              <h2>{t('feed.heading')}</h2>
            </div>
            <label className="sort-label">
              {t('feed.sortBy')}
              <select value={sort} onChange={(e) => setSort(e.target.value)}>
                <option value="recent">
                  {matching ? t('feed.sortBest') : t('feed.sortNewest')}
                </option>
                <option value="low">{t('feed.sortLow')}</option>
                <option value="high">{t('feed.sortHigh')}</option>
              </select>
            </label>
          </div>
          <div className="filter-tabs" aria-label={t('feed.filters')}>
            {['', ...postTypes].map((pt) => (
              <button
                key={pt}
                aria-pressed={type === pt}
                onClick={() => setType(pt)}
              >
                {pt ? postTypeLabel(t, pt) : t('feed.allPosts')}
              </button>
            ))}
          </div>
          <p className="results" aria-live="polite">
            {t('feed.results', { count: filtered.length })}{' '}
            <span>{t('feed.live')}</span>
          </p>
          {matching &&
          (profileLoading || !hasProfile) ? null : filtered.length ? (
            <div className="room-grid">
              {shown.map((p) => (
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
              {filtered.length > shown.length && (
                <button
                  type="button"
                  className="load-more"
                  onClick={() =>
                    setPaging({ key: filterKey, pages: pages + 1 })
                  }
                >
                  {t('feed.showMore', {
                    remaining: filtered.length - shown.length,
                  })}
                </button>
              )}
            </div>
          ) : (
            <div className="empty">
              <h3>
                {matching ? t('feed.emptyMatchTitle') : t('feed.emptyTitle')}
              </h3>
              <p>{matching ? t('feed.emptyMatchBody') : t('feed.emptyBody')}</p>
              {matching && (
                <p>
                  <Link to="/profile">{t('feed.editPreferences')}</Link>
                </p>
              )}
              <button
                onClick={() => {
                  setQuery('')
                  setType('')
                  setMaxRent('')
                }}
              >
                {t('feed.clear')}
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
              {t('aside.shareTitle1')}
              <br />
              {t('aside.shareTitle2')}
            </h2>
            <p>{t('aside.shareBody')}</p>
            <Link className="button" to="/post">
              {t('aside.postRoom')}
            </Link>
            <small>{t('aside.forRoommates')}</small>
          </div>
          <div className="owner-callout">
            <h3>{t('aside.ownerTitle')}</h3>
            <p>{t('aside.ownerBody')}</p>
            <p>{t('aside.ownerApp')}</p>
          </div>
          <div className="tips">
            <h3>{t('aside.tipsTitle')}</h3>
            <p>{t('aside.tipsBody')}</p>
          </div>
        </aside>
      </div>
    </>
  )
}
function Detail({
  listings,
  source,
  profile,
}: {
  listings: Listing[]
  source: MatchListing[]
  profile: MatchProfile | null
}) {
  const { t } = useTranslation()
  const { id } = useParams()
  const listing = listings.find((p) => p.id === id && p.status === 'approved')
  const rawListing = source.find((p) => p.id === id)
  if (!listing)
    return (
      <div className="empty">
        <h1>{t('detail.unavailable')}</h1>
        <Link to="/">{t('detail.browse')}</Link>
      </div>
    )
  return (
    <section className="narrow detail">
      <Link className="text-link" to="/">
        {t('detail.back')}
      </Link>
      <RoomImage listing={listing} />
      <p className="location">{listing.area}</p>
      <h1>{listing.title}</h1>
      <div className="price">
        <strong>৳{money(listing.rent)}</strong>{' '}
        {t('card.priceSuffix', { basis: basisLabel(t, listing.rentBasis) })}
      </div>
      <p>{listing.description}</p>
      {rawListing && <ContactPoster listing={rawListing} />}
      {rawListing && (
        <ListingNearby
          listing={rawListing}
          profile={profile}
          apiKey={import.meta.env.VITE_GOOGLE_MAPS_API_KEY ?? ''}
          mapId={import.meta.env.VITE_GOOGLE_MAP_ID}
        />
      )}
      {listing.role === 'Owner' && (
        <p>
          <strong>{t('detail.smokingRequirement')}</strong>{' '}
          {smokingLabel(t, listing.smokingRequirement)}
        </p>
      )}
      {listing.rentalKind === 'apartment' && listing.apartment && (
        <section aria-label={t('detail.layoutRegion')}>
          <h2>{t('detail.apartmentDetails')}</h2>
          <p>{apartmentText(t, listing.apartment)}</p>
        </section>
      )}
      <div className="amenities">
        {listing.amenities.map((a) => (
          <span key={a}>{a}</span>
        ))}
      </div>
      <h2>{t('detail.postedBy', { name: listing.author })}</h2>
      <p>
        {t(`role.${listing.role}`)} ·{' '}
        {listing.rentalKind === 'apartment'
          ? listing.seats
            ? t('detail.entireAvailable')
            : t('detail.apartmentUnavailable')
          : t('detail.availableSeats', { count: listing.seats })}
      </p>
      <p className="demo-note">{t('detail.note')}</p>
    </section>
  )
}
function toDisplay(l: MatchListing, t: TFunction): Listing {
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
    description: t(
      l.availableUntil ? 'detail.summaryUntil' : 'detail.summary',
      {
        description: l.description,
        utilities:
          l.utilities == null ? t('common.notProvided') : `৳${l.utilities}`,
        deposit: l.deposit,
        basis: stored(t, BASIS_KEYS, l.rentBasis),
        from: l.availableFrom || t('detail.dateUnconfirmed'),
        until: l.availableUntil,
      },
    ),
    amenities: l.amenities,
    status: l.status,
    image: genericRoomPhoto(l.id),
    photos: l.photos ?? [],
  }
}
export default function App() {
  const { t, i18n } = useTranslation()
  const matchingLabels =
    i18n.language === 'bn' ? MATCHING_LABELS_BN : MATCHING_LABELS_EN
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
  const universities = useUniversities()
  const [nearMyUni, setNearMyUni] = useState(false)
  const uniId = activeProfile?.universityId
  const listings = (
    nearMyUni && uniId
      ? source.filter((l) => isNearUniversity(l, uniId, universities))
      : source
  ).map((l) => toDisplay(l, t))
  const matches = activeProfile
    ? rankListings(activeProfile, source, user?.uid)
    : []
  const feed = (matching = false) => (
    <Feed
      universityFilter={!matching && uniId && (
        <label className="near-uni-filter">
          <input
            type="checkbox"
            checked={nearMyUni}
            onChange={(e) => setNearMyUni(e.target.checked)}
          />{' '}
          <span>{t('feed.nearUniversity', { km: NEAR_UNIVERSITY_KM })}</span>
        </label>
      )}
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
        {t('header.skip')}
      </a>
      <header className="site-header">
        <Link className="brand" to="/">
          <span className="brand-mark">⌂</span>FlatMate<span>BD</span>
        </Link>
        <nav aria-label={t('nav.main')}>
          <NavLink to="/" end>
            {t('nav.rooms')}
          </NavLink>
          <NavLink to="/matches">{t('nav.forYou')}</NavLink>
          <NavLink to="/profile">{t('nav.preferences')}</NavLink>
          <NavLink to="/messages">{t('nav.messages')}</NavLink>
          <NavLink to="/notifications">{t('nav.notifications')}</NavLink>
          <LanguageSwitcher />
        </nav>
        <div className="header-actions">
          <Link className="button header-post" to="/post">
            {t('header.post')}
          </Link>
          {/* Show spinner while Firebase resolves auth state */}
          {loading ? (
            <span
              className="auth-loading"
              aria-label={t('header.checkingSignIn')}
            />
          ) : user ? (
            <UserMenu />
          ) : (
            <Link className="client-login" to="/login">
              {t('header.signIn')}
            </Link>
          )}
        </div>
      </header>
      <main id="main" tabIndex={-1}>
        {error && (
          <p className="matching-panel" role="alert">
            {t('app.loadError', { error })}
          </p>
        )}
        {feedLoading && <p role="status">{t('app.loadingRooms')}</p>}
        <Routes>
          <Route path="/login" element={<GoogleLoginPage />} />
          <Route path="/messages" element={<MessagesPage />} />
          <Route path="/notifications" element={<NotificationsPage />} />
          <Route path="/messages/:id" element={<MessagesPage />} />
          <Route path="/" element={feed()} />
          <Route path="/dashboard" element={feed()} />
          <Route path="/matches" element={feed(true)} />
          <Route
            path="/profile"
            element={
              user ? (
                <>
                  <MatchingProfile
                    key={user.uid}
                    uid={user.uid}
                    labels={matchingLabels}
                  />
                  <section className="matching-panel">
                    <Link className="button primary" to="/matches">
                      {t('profile.findFlatmates')}
                    </Link>
                    <p>{t('profile.saveFirst')}</p>
                  </section>
                </>
              ) : (
                <section className="matching-panel">
                  <h1>{t('profile.title')}</h1>
                  <Link to="/login">{t('profile.signIn')}</Link>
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
                  labels={matchingLabels}
                />
              ) : (
                <section className="matching-panel">
                  <Link to="/login">{t('post.signIn')}</Link>
                </section>
              )
            }
          />
          <Route
            path="/rooms/:id"
            element={
              <Detail
                listings={listings}
                source={source}
                profile={activeProfile}
              />
            }
          />
          <Route
            path="/submitted"
            element={
              <section className="narrow empty">
                <span className="success-mark">✓</span>
                <h1>{t('submitted.title')}</h1>
                <p>{t('submitted.body')}</p>
                <Link className="button" to="/">
                  {t('submitted.back')}
                </Link>
              </section>
            }
          />
          <Route
            path="*"
            element={
              <div className="empty">
                <h1>{t('notFound.title')}</h1>
                <Link to="/">{t('notFound.link')}</Link>
              </div>
            }
          />
        </Routes>
      </main>
      <footer>
        <Link className="brand" to="/">
          FlatMate<span>BD</span>
        </Link>
        <p>{t('footer.tagline')}</p>
        <small>{t('footer.note')}</small>
      </footer>
    </BrowserRouter>
  )
}
