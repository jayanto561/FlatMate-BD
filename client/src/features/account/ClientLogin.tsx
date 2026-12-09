import { useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'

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
  'onboarding.steps.about',
  'onboarding.steps.habits',
  'onboarding.steps.roommate',
  'onboarding.steps.review',
]
/**
 * Answers are kept as the English option text. Only the text shown for an option is translated,
 * through this value-to-key table.
 */
const OPTION_KEYS: Record<string, string> = {
  Student: 'onboarding.options.student',
  'Working professional': 'onboarding.options.professional',
  Other: 'onboarding.options.other',
  No: 'onboarding.options.no',
  Occasionally: 'onboarding.options.occasionally',
  Yes: 'onboarding.options.yes',
  'Prefer not to say': 'onboarding.options.preferNotToSay',
  'Early sleeper': 'onboarding.options.earlySleeper',
  'Night owl': 'onboarding.options.nightOwl',
  'Flexible / varies': 'onboarding.options.flexible',
  'Very tidy': 'onboarding.options.veryTidy',
  'Generally tidy': 'onboarding.options.generallyTidy',
  'Relaxed, with shared cleaning': 'onboarding.options.relaxed',
  Islam: 'onboarding.options.islam',
  Hinduism: 'onboarding.options.hinduism',
  Buddhism: 'onboarding.options.buddhism',
  Christianity: 'onboarding.options.christianity',
  'Other faith': 'onboarding.options.otherFaith',
  'No religious affiliation': 'onboarding.options.noAffiliation',
  'Non-smoking roommate preferred': 'onboarding.options.nonSmokingPreferred',
  'Only if they smoke outside': 'onboarding.options.smokeOutside',
  'Comfortable with smoking': 'onboarding.options.comfortableSmoking',
  'No preference': 'onboarding.options.noPreference',
  'Comfortable sharing across religions': 'onboarding.options.acrossReligions',
  'Would like to discuss household practices first':
    'onboarding.options.discussFirst',
  'Prefer someone of the same religion': 'onboarding.options.sameReligion',
}
/** Fields answered from a fixed list; the rest are free text and shown as typed. */
const CHOICE_FIELDS: (keyof ClientProfile)[] = [
  'occupation',
  'smoking',
  'roommateSmoking',
  'sleep',
  'cleanliness',
  'religion',
  'differentReligion',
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
  const { t } = useTranslation()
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
            {optional
              ? t('onboarding.options.preferNotToSay')
              : t('onboarding.chooseOption')}
          </option>
          {options.map((option) => (
            <option key={option} value={option}>
              {OPTION_KEYS[option] ? t(OPTION_KEYS[option]) : option}
            </option>
          ))}
        </select>
      </label>
    )
  }
  return (
    <section className="login-layout">
      <aside className="login-intro">
        <p className="eyebrow">{t('login.eyebrow')}</p>
        <h1>
          {t('login.title1')}
          <br />
          {t('login.title2')}
        </h1>
        <p>{t('onboarding.lead')}</p>
        <ul>
          <li>{t('onboarding.point1')}</li>
          <li>{t('onboarding.point2')}</li>
          <li>{t('onboarding.point3')}</li>
        </ul>
        <p className="privacy-copy">{t('onboarding.privacy')}</p>
        <Link className="text-link" to="/">
          {t('login.keepBrowsing')}
        </Link>
      </aside>
      <div className="onboarding-card">
        <ol className="step-list" aria-label={t('onboarding.progress')}>
          {steps.map((label, index) => (
            <li key={label} aria-current={step === index ? 'step' : undefined}>
              <span>{index < step ? '✓' : index + 1}</span>
              <small>{t(label)}</small>
            </li>
          ))}
        </ol>
        <h2 ref={heading} tabIndex={-1}>
          {t(steps[step])}
        </h2>
        <p className="step-caption">
          {t('onboarding.stepOf', { step: step + 1 })} ·{' '}
          {step === 3 ? t('onboarding.captionReview') : t('onboarding.caption')}
        </p>
        <form onSubmit={next} className="onboarding-form">
          {step === 0 && (
            <>
              <label>
                {t('onboarding.name')}
                <input
                  autoComplete="name"
                  value={draft.name}
                  onChange={(e) => update('name', e.target.value)}
                  required
                  pattern=".*\S.*"
                  maxLength={80}
                  placeholder={t('onboarding.namePlaceholder')}
                />
              </label>
              {choice('occupation', t('onboarding.occupation'), [
                'Student',
                'Working professional',
                'Other',
              ])}
              <label>
                {t('onboarding.area')}
                <input
                  value={draft.area}
                  onChange={(e) => update('area', e.target.value)}
                  required
                  pattern=".*\S.*"
                  maxLength={100}
                  placeholder={t('onboarding.areaPlaceholder')}
                />
              </label>
              <label>
                {t('onboarding.budget')}
                <input
                  type="number"
                  min="1"
                  max="1000000"
                  step="1"
                  value={draft.budget}
                  onChange={(e) => update('budget', e.target.value)}
                  required
                  placeholder={t('onboarding.budgetPlaceholder')}
                />
              </label>
            </>
          )}
          {step === 1 && (
            <>
              {choice('smoking', t('onboarding.smoking'), [
                'No',
                'Occasionally',
                'Yes',
                'Prefer not to say',
              ])}
              {choice('sleep', t('onboarding.sleep'), [
                'Early sleeper',
                'Night owl',
                'Flexible / varies',
              ])}
              {choice('cleanliness', t('onboarding.cleanliness'), [
                'Very tidy',
                'Generally tidy',
                'Relaxed, with shared cleaning',
              ])}
              {choice(
                'religion',
                t('onboarding.religion'),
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
              {choice('roommateSmoking', t('onboarding.roommateSmoking'), [
                'Non-smoking roommate preferred',
                'Only if they smoke outside',
                'Comfortable with smoking',
                'No preference',
              ])}
              {choice(
                'differentReligion',
                t('onboarding.differentReligion'),
                [
                  'Comfortable sharing across religions',
                  'Would like to discuss household practices first',
                  'Prefer someone of the same religion',
                  'No preference',
                ],
                true,
              )}
              <p className="field-help">{t('onboarding.optionalHelp')}</p>
              <label>
                {t('onboarding.about')}
                <textarea
                  rows={4}
                  maxLength={1000}
                  value={draft.about}
                  onChange={(e) => update('about', e.target.value)}
                  placeholder={t('onboarding.aboutPlaceholder')}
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
                <span>{t('onboarding.consent')}</span>
              </label>
              <button className="google-button" type="button" disabled>
                <span aria-hidden="true">G</span> {t('onboarding.googleSoon')}
              </button>
              <p className="field-help">{t('onboarding.googleHelp')}</p>
            </>
          )}
          <div className="onboarding-actions">
            {step > 0 && (
              <button
                type="button"
                className="secondary"
                onClick={() => move(step - 1)}
              >
                {t('onboarding.back')}
              </button>
            )}
            <button className="button" type="submit">
              {step === 3 ? t('onboarding.finish') : t('onboarding.continue')}
            </button>
          </div>
          <p className="field-help">{t('onboarding.previewHelp')}</p>
        </form>
      </div>
    </section>
  )
}
function ProfileDetails({ profile }: { profile: ClientProfile }) {
  const { t } = useTranslation()
  const labels: Record<keyof ClientProfile, string> = {
    name: t('onboarding.fields.name'),
    occupation: t('onboarding.fields.occupation'),
    area: t('onboarding.fields.area'),
    budget: t('onboarding.fields.budget'),
    smoking: t('onboarding.fields.smoking'),
    roommateSmoking: t('onboarding.fields.roommateSmoking'),
    sleep: t('onboarding.fields.sleep'),
    cleanliness: t('onboarding.fields.cleanliness'),
    religion: t('onboarding.fields.religion'),
    differentReligion: t('onboarding.fields.differentReligion'),
    about: t('onboarding.fields.about'),
  }
  const shown = (key: keyof ClientProfile) => {
    const value = profile[key]
    if (!value) return t('common.notProvided')
    return CHOICE_FIELDS.includes(key) && OPTION_KEYS[value]
      ? t(OPTION_KEYS[value])
      : value
  }
  return (
    <dl className="profile-details">
      {(Object.keys(labels) as (keyof ClientProfile)[]).map((key) => (
        <div key={key}>
          <dt>{labels[key]}</dt>
          <dd>{shown(key)}</dd>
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
  const { t } = useTranslation()
  if (!profile)
    return (
      <section className="narrow empty">
        <h1>{t('onboarding.profile.emptyTitle')}</h1>
        <p>{t('onboarding.profile.emptyBody')}</p>
        <Link className="button" to="/login">
          {t('onboarding.profile.setup')}
        </Link>
        <Link className="text-link" to="/">
          {t('onboarding.profile.browse')}
        </Link>
      </section>
    )
  return (
    <section className="narrow">
      <p className="eyebrow">{t('onboarding.profile.eyebrow')}</p>
      <h1>{t('onboarding.profile.welcome', { name: profile.name })}</h1>
      <p className="intro">{t('onboarding.profile.intro')}</p>
      <div className="onboarding-card">
        <ProfileDetails profile={profile} />
        <div className="onboarding-actions">
          <Link className="button" to="/login">
            {t('onboarding.profile.edit')}
          </Link>
          <button className="secondary" onClick={clear}>
            {t('onboarding.profile.clear')}
          </button>
        </div>
      </div>
      <Link className="text-link" to="/">
        {t('onboarding.profile.browseAll')}
      </Link>
    </section>
  )
}
