import i18next from 'i18next'
import { initReactI18next } from 'react-i18next'
import en from './en.json'
import bn from './bn.json'

export const LANGUAGES = [
  { code: 'en', label: 'English' },
  { code: 'bn', label: 'বাংলা' },
] as const

const STORAGE_KEY = 'flatmate-lang'

function startingLanguage(): string {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved === 'en' || saved === 'bn') return saved
  } catch {
    // Storage can be blocked; fall back to English.
  }
  return 'en'
}

export function setLanguage(code: 'en' | 'bn'): void {
  try {
    localStorage.setItem(STORAGE_KEY, code)
  } catch {
    // Ignored: the choice still applies for this session.
  }
  void i18next.changeLanguage(code)
  document.documentElement.lang = code
}

void i18next.use(initReactI18next).init({
  resources: { en: { translation: en }, bn: { translation: bn } },
  lng: startingLanguage(),
  fallbackLng: 'en',
  interpolation: { escapeValue: false },
})
document.documentElement.lang = i18next.language
