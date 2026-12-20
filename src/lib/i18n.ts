import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import ar from '@/locales/ar.json'

export const defaultNS = 'translation'
export const resources = { ar: { [defaultNS]: ar } } as const

declare module 'i18next' {
  interface CustomTypeOptions {
    defaultNS: typeof defaultNS
    resources: (typeof resources)['ar']
  }
}

void i18n.use(initReactI18next).init({
  resources,
  lng: 'ar',
  supportedLngs: ['ar'],
  fallbackLng: false,
  defaultNS,
  initAsync: false,
  interpolation: { escapeValue: false },
  // Make missing keys identifiable during development only.
  saveMissing: import.meta.env.DEV,
  missingKeyHandler: (_lngs, _ns, key) => {
    console.error(`[i18n] Missing translation key: "${key}"`)
  },
  parseMissingKeyHandler: (key) => (import.meta.env.DEV ? `⚠ ${key}` : ''),
})

export default i18n
