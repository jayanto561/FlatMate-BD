import { useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'

export interface ClientProfile {
  name: string
  occupation: string
  area: string
  budget: string
  smoking: string
  roommateSmoking: string
  sleep: string
  cleanliness: string
  religion: string
  differentReligion: string
  about: string
}
const emptyProfile: ClientProfile = {
  name: '',
  occupation: '',
  area: '',
  budget: '',
  smoking: '',
  roommateSmoking: '',
  sleep: '',
  cleanliness: '',
  religion: '',
  differentReligion: '',
  about: '',
}
const steps = [
  'About you',
  'Living habits',
  'Roommate preferences',
  'Review & login',
]
export function ClientLogin({
  profile,
  complete,
}: {
  profile: ClientProfile | null
  complete: (profile: ClientProfile) => void
}) {
  const [draft, setDraft] = useState<ClientProfile>(profile ?? emptyProfile)
  const [step, setStep] = useState(0)
  const [consent, setConsent] = useState(false)
  const heading = useRef<HTMLHeadingElement>(null)
  const navigate = useNavigate()
  function update(field: keyof ClientProfile, value: string) {
    setDraft((prev) => ({ ...prev, [field]: value }))
  }
  function move(next: number) {
    setStep(next)
    requestAnimationFrame(() => heading.current?.focus())
  }
  function next(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (step < 3) move(step + 1)
    else {
      complete({
        ...draft,
        name: draft.name.trim(),
        area: draft.area.trim(),
        about: draft.about.trim(),
      })
      navigate('/dashboard')
    }
  }
  function choice(
    field: keyof ClientProfile,
    title: string,
    options: string[],
    optional = false,
  ) {
    return (
      <label>
        {title}
        <select
          value={draft[field]}
          required={!optional}
          onChange={(e) => update(field, e.target.value)}
        >
          <option value="">
            {optional ? 'Prefer not to say' : 'Choose an option'}
          </option>
          {options.map((option) => (
            <option key={option}>{option}</option>
          ))}
        </select>
      </label>
    )
  }
  return (
    <section className="login-layout">
      <aside className="login-intro">
        <p className="eyebrow">CLIENT LOGIN</p>
        <h1>
          A home that
          <br />
          fits your life.
        </h1>
        <p>
          Tell us a little about yourself and the people you would enjoy living
          with before completing your first login.
        </p>
        <ul>
          <li>Your living habits</li>
          <li>Your room and budget preferences</li>
          <li>What matters in a roommate</li>
        </ul>
        <p className="privacy-copy">
          Religion and faith-related preferences are optional. You can leave
          them unanswered. Your answers are not displayed on public room posts.
        </p>
        <Link className="text-link" to="/">
          Keep browsing without logging in
        </Link>
      </aside>
      <div className="onboarding-card">
        <ol className="step-list" aria-label="Profile setup progress">
          {steps.map((label, index) => (
            <li key={label} aria-current={step === index ? 'step' : undefined}>
              <span>{index < step ? '✓' : index + 1}</span>
              <small>{label}</small>
            </li>
          ))}
        </ol>
        <h2 ref={heading} tabIndex={-1}>
          {steps[step]}
        </h2>
        <p className="step-caption">
          Step {step + 1} of 4 ·{' '}
          {step === 3
            ? 'Check your answers before continuing.'
            : 'A few details to help you find your people.'}
        </p>
        <form onSubmit={next} className="onboarding-form">
          {step === 0 && (
            <>
              <label>
                Your name
                <input
                  autoComplete="name"
                  value={draft.name}
                  onChange={(e) => update('name', e.target.value)}
                  required
                  pattern=".*\S.*"
                  maxLength={80}
                  placeholder="What should we call you?"
                />
              </label>
              {choice('occupation', 'What do you do?', [
                'Student',
                'Working professional',
                'Other',
              ])}
              <label>
                Preferred area or city
                <input
                  value={draft.area}
                  onChange={(e) => update('area', e.target.value)}
                  required
                  pattern=".*\S.*"
                  maxLength={100}
                  placeholder="e.g. Bashundhara, Dhaka"
                />
              </label>
              <label>
                Maximum monthly rent (৳)
                <input
                  type="number"
                  min="1"
                  max="1000000"
                  step="1"
                  value={draft.budget}
                  onChange={(e) => update('budget', e.target.value)}
                  required
                  placeholder="e.g. 8000"
                />
              </label>
            </>
          )}
          {step === 1 && (
            <>
              {choice('smoking', 'Do you smoke?', [
                'No',
                'Occasionally',
                'Yes',
                'Prefer not to say',
              ])}
              {choice('sleep', 'Your usual sleep schedule', [
                'Early sleeper',
                'Night owl',
                'Flexible / varies',
              ])}
              {choice('cleanliness', 'How do you like to keep your space?', [
                'Very tidy',
                'Generally tidy',
                'Relaxed, with shared cleaning',
              ])}
              {choice(
                'religion',
                'Your religion (optional)',
                [
                  'Islam',
                  'Hinduism',
                  'Buddhism',
                  'Christianity',
                  'Other faith',
                  'No religious affiliation',
                ],
                true,
              )}
            </>
          )}
          {step === 2 && (
            <>
              {choice(
                'roommateSmoking',
                'Are you comfortable with a roommate who smokes?',
                [
                  'Non-smoking roommate preferred',
                  'Only if they smoke outside',
                  'Comfortable with smoking',
                  'No preference',
                ],
              )}
              {choice(
                'differentReligion',
                'Sharing with someone of a different religion (optional)',
                [
                  'Comfortable sharing across religions',
                  'Would like to discuss household practices first',
                  'Prefer someone of the same religion',
                  'No preference',
                ],
                true,
              )}
              <p className="field-help">
                These optional answers describe your shared-living preferences.
                They do not hide any listings or exclude people from the public
                feed.
              </p>
              <label>
                What else would you like in a roommate? (optional)
                <textarea
                  rows={4}
                  maxLength={1000}
                  value={draft.about}
                  onChange={(e) => update('about', e.target.value)}
                  placeholder="e.g. Quiet on study nights, happy to share cooking, respectful of personal space…"
                />
              </label>
            </>
          )}
          {step === 3 && (
            <>
              <ProfileDetails profile={draft} />
              <label className="consent-label">
                <input
                  type="checkbox"
                  checked={consent}
                  onChange={(e) => setConsent(e.target.checked)}
                  required
                />
                <span>
                  I agree to use these answers for my demo profile. I can edit
                  or clear them at any time.
                </span>
              </label>
              <button className="google-button" type="button" disabled>
                <span aria-hidden="true">G</span> Continue with Google · Coming
                soon
              </button>
              <p className="field-help">
                Google / Gmail sign-in will be connected when the backend is
                ready. No Google account or email is accessed in this preview.
              </p>
            </>
          )}
          <div className="onboarding-actions">
            {step > 0 && (
              <button
                type="button"
                className="secondary"
                onClick={() => move(step - 1)}
              >
                Back
              </button>
            )}
            <button className="button" type="submit">
              {step === 3 ? 'Finish demo profile' : 'Continue'}
            </button>
          </div>
          <p className="field-help">
            Frontend preview: answers stay in memory only and reset when you
            refresh. This does not create or authenticate an account.
          </p>
        </form>
      </div>
    </section>
  )
}
function ProfileDetails({ profile }: { profile: ClientProfile }) {
  const labels: Record<keyof ClientProfile, string> = {
    name: 'Name',
    occupation: 'Occupation',
    area: 'Preferred area',
    budget: 'Monthly budget (৳)',
    smoking: 'Smoking',
    roommateSmoking: 'Roommate smoking preference',
    sleep: 'Sleep schedule',
    cleanliness: 'Cleanliness',
    religion: 'Religion (optional)',
    differentReligion: 'Different-religion sharing (optional)',
    about: 'Other roommate preferences',
  }
  return (
    <dl className="profile-details">
      {(Object.keys(labels) as (keyof ClientProfile)[]).map((key) => (
        <div key={key}>
          <dt>{labels[key]}</dt>
          <dd>{profile[key] || 'Not provided'}</dd>
        </div>
      ))}
    </dl>
  )
}
export function ClientProfilePage({
  profile,
  clear,
}: {
  profile: ClientProfile | null
  clear: () => void
}) {
  if (!profile)
    return (
      <section className="narrow empty">
        <h1>Your client profile</h1>
        <p>
          Complete your preferences to preview your profile, or browse all
          published posts without logging in.
        </p>
        <Link className="button" to="/login">
          Set up client profile
        </Link>
        <Link className="text-link" to="/">
          Browse rooms
        </Link>
      </section>
    )
  return (
    <section className="narrow">
      <p className="eyebrow">YOUR DEMO PROFILE</p>
      <h1>Welcome, {profile.name}.</h1>
      <p className="intro">
        Your preferences are ready to review. Real Google login and personalized
        matching will be connected later.
      </p>
      <div className="onboarding-card">
        <ProfileDetails profile={profile} />
        <div className="onboarding-actions">
          <Link className="button" to="/login">
            Edit preferences
          </Link>
          <button className="secondary" onClick={clear}>
            Clear demo profile
          </button>
        </div>
      </div>
      <Link className="text-link" to="/">
        Browse all rooms
      </Link>
    </section>
  )
}
