import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import enCreation from './en/creation.json'
import enEndings from './en/endings.json'
import enEnding from './en/ending.json'
import enEndingsGallery from './en/endingsGallery.json'
import enEventsCatalog from './en/eventsCatalog.json'
import enEvents from './en/events.json'
import enNpcs from './en/npcs.json'
import enOrigins from './en/origins.json'
import enTechniques from './en/techniques.json'
import enUi from './en/ui.json'
import enSheet from './en/sheet.json'
import enSummary from './en/summary.json'
import ptCreation from './pt/creation.json'
import ptEndings from './pt/endings.json'
import ptEnding from './pt/ending.json'
import ptEndingsGallery from './pt/endingsGallery.json'
import ptEventsCatalog from './pt/eventsCatalog.json'
import ptEvents from './pt/events.json'
import ptNpcs from './pt/npcs.json'
import ptOrigins from './pt/origins.json'
import ptTechniques from './pt/techniques.json'
import ptUi from './pt/ui.json'
import ptSheet from './pt/sheet.json'
import ptSummary from './pt/summary.json'

export const SUPPORTED_LANGUAGES = ['pt', 'en'] as const
export type Language = (typeof SUPPORTED_LANGUAGES)[number]
export const LANGUAGE_STORAGE_KEY = 'jujutsu-career.language'

const resources = {
  pt: {
    translation: {
      ui: ptUi,
      creation: ptCreation,
      events: ptEvents,
      eventsCatalog: ptEventsCatalog,
      npcs: ptNpcs,
      techniques: ptTechniques,
      origins: ptOrigins,
      endings: ptEndings,
      ending: ptEnding,
      endingsGallery: ptEndingsGallery,
      sheet: ptSheet,
      summary: ptSummary,
    },
  },
  en: {
    translation: {
      ui: enUi,
      creation: enCreation,
      events: enEvents,
      eventsCatalog: enEventsCatalog,
      npcs: enNpcs,
      techniques: enTechniques,
      origins: enOrigins,
      endings: enEndings,
      ending: enEnding,
      endingsGallery: enEndingsGallery,
      sheet: enSheet,
      summary: enSummary,
    },
  },
} as const

const getStoredLanguage = (): Language => {
  if (typeof window === 'undefined') {
    return 'pt'
  }

  const storedLanguage = window.localStorage.getItem(LANGUAGE_STORAGE_KEY)
  return storedLanguage === 'en' ? 'en' : 'pt'
}

void i18n.use(initReactI18next).init({
  resources,
  lng: getStoredLanguage(),
  fallbackLng: 'en',
  interpolation: { escapeValue: false },
})

export const changeLanguage = async (language: Language): Promise<void> => {
  if (typeof window !== 'undefined') {
    window.localStorage.setItem(LANGUAGE_STORAGE_KEY, language)
  }

  await i18n.changeLanguage(language)
}

export default i18n
