import { useTranslation } from 'react-i18next'
import { LANGUAGES, setLanguage } from '../../i18n'

export function LanguageSwitcher() {
  const { i18n, t } = useTranslation()
  return (
    <label className="language-switch">
      <span className="visually-hidden">{t('nav.language')}</span>
      <select
        value={i18n.language.startsWith('bn') ? 'bn' : 'en'}
        onChange={(e) => setLanguage(e.target.value as 'en' | 'bn')}
      >
        {LANGUAGES.map((l) => (
          <option key={l.code} value={l.code}>
            {l.label}
          </option>
        ))}
      </select>
    </label>
  )
}
