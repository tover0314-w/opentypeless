import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ChevronDown } from 'lucide-react'
import type { AppConfig } from '../stores/appStore'
import { SettingsRow } from './Settings/shared/SettingsRow'
import { Toggle } from './Settings/shared/Toggle'
import { TARGET_LANGUAGES } from '../lib/constants'
import { Select } from './shared/Select'
import { LANGUAGE_VARIANTS, type VariantLanguage } from '../lib/languageVariants'

export function PersonalizationAdvanced({
  config,
  onChange,
}: {
  config: AppConfig
  onChange: (patch: Partial<AppConfig>) => void
}) {
  const { t, i18n } = useTranslation()
  const chinese = i18n.language.startsWith('zh')
  const [open, setOpen] = useState(false)
  const [detail, setDetail] = useState<'variants' | null>(null)
  return (
    <section className="mb-6">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="flex min-h-11 w-full cursor-pointer items-center justify-between text-left text-[14px] text-text-secondary"
      >
        {chinese ? '高级设置' : 'Advanced settings'}
        <ChevronDown size={15} className={open ? 'rotate-180' : ''} />
      </button>
      {open && (
        <div className="surface-muted divide-y divide-border-thin px-5">
          <SettingsRow
            title={t('settings.translationTarget')}
            description={t('modelsPage.translationLanguageDesc')}
          >
            <Select
              aria-label={t('settings.translationTarget')}
              value={config.translation.active_target}
              options={TARGET_LANGUAGES.map((language) => ({
                value: language.value,
                label: language.labelKey ? t(language.labelKey) : language.label,
              }))}
              onChange={(active_target) => {
                const current = config.translation
                const targets = current.targets.includes(active_target)
                  ? current.targets
                  : current.targets.length < 5
                    ? [...current.targets, active_target]
                    : current.targets.map((code) =>
                        code === current.active_target ? active_target : code,
                      )
                onChange({ translation: { targets, active_target } })
              }}
            />
          </SettingsRow>
          <SettingsRow
            title={t('languageVariants.title')}
            description={t('languageVariants.description')}
          >
            <button
              type="button"
              aria-expanded={detail === 'variants'}
              className="field-control flex w-full items-center justify-between text-left"
              onClick={() => setDetail(detail === 'variants' ? null : 'variants')}
            >
              <span>
                {Object.keys(config.language_variants).length
                  ? chinese
                    ? `已设置 ${Object.keys(config.language_variants).length} 种语言`
                    : `${Object.keys(config.language_variants).length} languages configured`
                  : chinese
                    ? '保持原文'
                    : 'Preserve original'}
              </span>
              <ChevronDown size={15} className={detail === 'variants' ? 'rotate-180' : ''} />
            </button>
            {detail === 'variants' && (
              <div className="mt-3 border-t border-border-thin pt-3">
                {(Object.keys(LANGUAGE_VARIANTS) as VariantLanguage[]).map((base) => (
                  <div key={base} className="mb-3 flex items-center gap-4">
                    <span className="w-20 text-[13px] text-text-secondary">
                      {
                        {
                          en: 'English',
                          zh: '中文',
                          es: 'Español',
                          fr: 'Français',
                          pt: 'Português',
                        }[base]
                      }
                    </span>
                    <div className="min-w-0 flex-1">
                      <Select
                        aria-label={`${t('languageVariants.title')} ${base}`}
                        value={config.language_variants[base] ?? '__default__'}
                        options={[
                          {
                            value: '__default__',
                            label: chinese ? '保持原文' : 'Preserve original',
                          },
                          ...LANGUAGE_VARIANTS[base],
                        ]}
                        onChange={(next) => {
                          const language_variants = { ...config.language_variants }
                          if (next === '__default__') delete language_variants[base]
                          else language_variants[base] = next
                          onChange({ language_variants })
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </SettingsRow>
          <SettingsRow
            title={t('settings.selectedTextContext')}
            description={t('settings.selectedTextContextDesc')}
          >
            <div className="flex justify-end">
              <Toggle
                checked={config.selected_text_enabled}
                ariaLabel={t('settings.selectedTextContext')}
                onChange={(selected_text_enabled) => onChange({ selected_text_enabled })}
              />
            </div>
          </SettingsRow>
        </div>
      )}
    </section>
  )
}
