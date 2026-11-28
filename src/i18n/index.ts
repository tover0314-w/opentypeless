import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import en from './locales/en.json'
import zh from './locales/zh.json'
import ja from './locales/ja.json'
import ko from './locales/ko.json'
import fr from './locales/fr.json'
import de from './locales/de.json'
import es from './locales/es.json'
import pt from './locales/pt.json'
import ru from './locales/ru.json'
import it from './locales/it.json'
import { personalizationMessages } from './personalization'

function cachedLanguage(): string {
  try {
    return typeof localStorage !== 'undefined' ? localStorage.getItem('ui_language') || 'en' : 'en'
  } catch {
    return 'en'
  }
}

const savedLang = cachedLanguage()

i18n.use(initReactI18next).init({
  resources: {
    en: { translation: { ...en, personalization: personalizationMessages.en } },
    zh: { translation: { ...zh, personalization: personalizationMessages.zh } },
    ja: { translation: { ...ja, personalization: personalizationMessages.ja } },
    ko: { translation: { ...ko, personalization: personalizationMessages.ko } },
    fr: { translation: { ...fr, personalization: personalizationMessages.fr } },
    de: { translation: { ...de, personalization: personalizationMessages.de } },
    es: { translation: { ...es, personalization: personalizationMessages.es } },
    pt: { translation: { ...pt, personalization: personalizationMessages.pt } },
    ru: { translation: { ...ru, personalization: personalizationMessages.ru } },
    it: { translation: { ...it, personalization: personalizationMessages.it } },
  },
  lng: savedLang,
  fallbackLng: 'en',
  supportedLngs: ['en', 'zh', 'ja', 'ko', 'fr', 'de', 'es', 'pt', 'ru', 'it'],
  interpolation: { escapeValue: false },
})

function syncDocumentLanguage() {
  if (typeof document === 'undefined') return
  document.documentElement.lang = i18n.resolvedLanguage || 'en'
}

i18n.on('languageChanged', syncDocumentLanguage)
i18n.on('initialized', syncDocumentLanguage)
syncDocumentLanguage()

export default i18n
