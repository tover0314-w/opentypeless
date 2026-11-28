import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ChevronDown } from 'lucide-react'
import { useAppStore, type AppConfig } from '../stores/appStore'
import { SettingsRow } from './Settings/shared/SettingsRow'
import { SegmentedControl } from './Settings/shared/SegmentedControl'
import { Toggle } from './Settings/shared/Toggle'
import { useAutoSaveConfig } from './Settings/shared/useAutoSaveConfig'

export function PersonalizationSettings({ browserPreview }: { browserPreview: boolean }) {
  const { t } = useTranslation()
  const config = useAppStore((state) => state.config)
  const updateConfig = useAppStore((state) => state.updateConfig)
  const setSavedConfig = useAppStore((state) => state.setSavedConfig)
  const [preview, setPreview] = useState({ ...config.personalization, enabled: true })
  const [rulesOpen, setRulesOpen] = useState(false)
  const preferences = browserPreview ? preview : config.personalization
  useEffect(() => {
    if (!browserPreview && useAppStore.getState().savedConfig === null) {
      setSavedConfig(useAppStore.getState().config)
    }
  }, [browserPreview, setSavedConfig])

  const change = (patch: Partial<AppConfig['personalization']>) => {
    if (browserPreview) setPreview((previous) => ({ ...previous, ...patch }))
    else updateConfig({ personalization: { ...config.personalization, ...patch } })
  }

  return (
    <>
      {!browserPreview && <PersonalizationAutoSave />}
      <section
        aria-label={t('personalization.habits')}
        className="surface-muted mb-6 divide-y divide-border-thin px-5"
      >
        <SettingsRow
          title={t('personalization.enable')}
          description={t('personalization.enableHint')}
        >
          <div className="flex justify-end">
            <Toggle
              checked={preferences.enabled}
              onChange={(enabled) => change({ enabled })}
              ariaLabel={t('personalization.enable')}
            />
          </div>
        </SettingsRow>
        {[
          {
            title: t('personalization.detail'),
            description: t('personalization.detailHint'),
            key: 'detail',
            options: [
              { value: 'minimal', label: t('personalization.minimal') },
              { value: 'clean', label: t('personalization.clean') },
            ],
          },
          {
            title: t('personalization.tone'),
            description: t('personalization.toneHint'),
            key: 'tone',
            options: [
              { value: 'natural', label: t('personalization.natural') },
              { value: 'professional', label: t('personalization.professional') },
            ],
          },
          {
            title: t('personalization.structure'),
            description: t('personalization.structureHint'),
            key: 'structure',
            options: [
              { value: 'auto', label: t('personalization.auto') },
              { value: 'paragraphs', label: t('personalization.paragraphs') },
            ],
          },
        ].map((row) => (
          <SettingsRow key={row.key} title={row.title} description={row.description}>
            <div
              className={!preferences.enabled ? 'pointer-events-none opacity-50' : ''}
              inert={!preferences.enabled}
            >
              <SegmentedControl
                options={row.options}
                value={preferences[row.key as 'detail' | 'tone' | 'structure']}
                onChange={(value) => change({ [row.key]: value })}
              />
            </div>
          </SettingsRow>
        ))}
        <button
          type="button"
          aria-expanded={rulesOpen}
          onClick={() => setRulesOpen(!rulesOpen)}
          className="flex min-h-14 w-full cursor-pointer items-center justify-between py-4 text-left text-[14px] text-text-primary hover:text-accent"
        >
          {t('personalization.rules')}
          <ChevronDown size={15} className={rulesOpen ? 'rotate-180' : ''} />
        </button>
        {rulesOpen && (
          <div className="pb-4">
            <textarea
              aria-label={t('personalization.rules')}
              value={preferences.rules}
              disabled={!preferences.enabled}
              onChange={(event) => change({ rules: event.target.value })}
              maxLength={1000}
              rows={3}
              className="field-control w-full resize-y"
              placeholder={t('personalization.rulesPlaceholder')}
            />
            <p className="mt-2 text-[12px] text-text-tertiary">{t('personalization.rulesHint')}</p>
          </div>
        )}
      </section>
    </>
  )
}

function PersonalizationAutoSave() {
  useAutoSaveConfig()
  return null
}
