import { useState } from 'react'
import { createInstance } from 'i18next'
import { I18nextProvider } from 'react-i18next'
import { Moon, Sun } from 'lucide-react'
import { personalizationMessages } from '../i18n/personalization'
import appI18n from '../i18n'
import { MainLayout } from './MainLayout'
import { PersonalizationPage } from './PersonalizationPage'

const previewI18n = createInstance()
void previewI18n.init({
  resources: Object.fromEntries(
    Object.keys(personalizationMessages).map((locale) => [
      locale,
      {
        translation: {
          ...appI18n.getResourceBundle(locale, 'translation'),
          personalization: personalizationMessages[locale],
        },
      },
    ]),
  ),
  lng: 'zh',
  fallbackLng: 'zh',
  interpolation: { escapeValue: false },
})

export function PersonalizationPreview() {
  const [dark, setDark] = useState(false)
  const [language, setLanguage] = useState('zh')
  const [notice, setNotice] = useState('前端预览，不连接账号或设备。')
  return (
    <I18nextProvider i18n={previewI18n}>
      <div
        className={`${dark ? 'dark' : ''} flex h-screen min-w-[750px] flex-col bg-bg-primary text-text-primary`}
      >
        <div className="min-h-0 flex-1">
          <MainLayout
            previewPage="personalization"
            onPreviewAction={(label) =>
              setNotice(`「${label}」仅展示入口，本预览不跳转或连接服务。`)
            }
          >
            <PersonalizationPage browserPreview />
          </MainLayout>
        </div>
        <div className="flex items-center justify-between gap-3 px-5 py-2 text-[11px] text-text-tertiary">
          <span role="status">{notice}</span>
          <select
            aria-label="Preview language"
            value={language}
            onChange={(event) => {
              setLanguage(event.target.value)
              void previewI18n.changeLanguage(event.target.value)
            }}
            className="rounded-[6px] border border-border bg-bg-primary px-2 py-1"
          >
            {Object.entries({
              zh: '中文',
              en: 'English',
              ja: '日本語',
              ko: '한국어',
              fr: 'Français',
              de: 'Deutsch',
              es: 'Español',
              pt: 'Português',
              ru: 'Русский',
              it: 'Italiano',
            }).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => setDark(!dark)}
            className="flex shrink-0 items-center gap-1.5 text-text-secondary"
          >
            {dark ? <Sun size={13} /> : <Moon size={13} />}
            {dark ? '浅色外观' : '深色外观'}
          </button>
        </div>
      </div>
    </I18nextProvider>
  )
}
