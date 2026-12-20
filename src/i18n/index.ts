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
import { onboardingPracticeMessages } from './onboardingPractice'
import { experienceMessages } from './experience'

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
    en: {
      translation: {
        ...en,
        onboarding: { ...en.onboarding, desktopPractice: onboardingPracticeMessages.en },
        personalization: personalizationMessages.en,
        experience: experienceMessages.en,
      },
    },
    zh: {
      translation: {
        ...zh,
        onboarding: { ...zh.onboarding, desktopPractice: onboardingPracticeMessages.zh },
        personalization: personalizationMessages.zh,
        experience: experienceMessages.zh,
      },
    },
    ja: {
      translation: {
        ...ja,
        onboarding: { ...ja.onboarding, desktopPractice: onboardingPracticeMessages.ja },
        personalization: personalizationMessages.ja,
        experience: experienceMessages.ja,
      },
    },
    ko: {
      translation: {
        ...ko,
        onboarding: { ...ko.onboarding, desktopPractice: onboardingPracticeMessages.ko },
        personalization: personalizationMessages.ko,
        experience: experienceMessages.ko,
      },
    },
    fr: {
      translation: {
        ...fr,
        onboarding: { ...fr.onboarding, desktopPractice: onboardingPracticeMessages.fr },
        personalization: personalizationMessages.fr,
        experience: experienceMessages.fr,
      },
    },
    de: {
      translation: {
        ...de,
        onboarding: { ...de.onboarding, desktopPractice: onboardingPracticeMessages.de },
        personalization: personalizationMessages.de,
        experience: experienceMessages.de,
      },
    },
    es: {
      translation: {
        ...es,
        onboarding: { ...es.onboarding, desktopPractice: onboardingPracticeMessages.es },
        personalization: personalizationMessages.es,
        experience: experienceMessages.es,
      },
    },
    pt: {
      translation: {
        ...pt,
        onboarding: { ...pt.onboarding, desktopPractice: onboardingPracticeMessages.pt },
        personalization: personalizationMessages.pt,
        experience: experienceMessages.pt,
      },
    },
    ru: {
      translation: {
        ...ru,
        onboarding: { ...ru.onboarding, desktopPractice: onboardingPracticeMessages.ru },
        personalization: personalizationMessages.ru,
        experience: experienceMessages.ru,
      },
    },
    it: {
      translation: {
        ...it,
        onboarding: { ...it.onboarding, desktopPractice: onboardingPracticeMessages.it },
        personalization: personalizationMessages.it,
        experience: experienceMessages.it,
      },
    },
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
