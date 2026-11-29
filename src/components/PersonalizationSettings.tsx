import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ChevronDown } from 'lucide-react'
import { useAppStore, type AppConfig } from '../stores/appStore'
import { SettingsRow } from './Settings/shared/SettingsRow'
import { Select } from './shared/Select'
import { PersonalizationAdvanced } from './PersonalizationAdvanced'
import { Toggle } from './Settings/shared/Toggle'
import { useAutoSaveConfig } from './Settings/shared/useAutoSaveConfig'

export function PersonalizationSettings({
  browserPreview,
  onContextAdaptationChange,
}: {
  browserPreview: boolean
  onContextAdaptationChange?: (enabled: boolean) => void
}) {
  const { i18n } = useTranslation()
  const chinese = i18n.language.startsWith('zh')
  const stored = useAppStore((state) => state.config)
  const updateConfig = useAppStore((state) => state.updateConfig)
  const setSavedConfig = useAppStore((state) => state.setSavedConfig)
  const [preview, setPreview] = useState<AppConfig>({
    ...stored,
    polish_enabled: true,
    polish_style: 'minimal',
    context_adaptation_enabled: true,
  })
  const [rulesOpen, setRulesOpen] = useState(false)
  const config = browserPreview ? preview : stored
  const rules = [
    config.polish_custom_prompt.trim(),
    config.personalization.enabled ? config.personalization.rules.trim() : '',
  ]
    .filter(Boolean)
    .join('\n\n')
  const change = (patch: Partial<AppConfig>) => {
    if (browserPreview) setPreview((previous) => ({ ...previous, ...patch }))
    else updateConfig(patch)
  }
  useEffect(() => {
    if (!browserPreview && useAppStore.getState().savedConfig === null) {
      setSavedConfig(useAppStore.getState().config)
    }
  }, [browserPreview, setSavedConfig])
  const value = config.polish_enabled ? config.polish_style : 'off'
  const options = [
    { value: 'off', label: chinese ? '关闭' : 'Off' },
    { value: 'minimal', label: chinese ? '轻改' : 'Light cleanup' },
    { value: 'clean', label: chinese ? '整理' : 'Organize' },
    { value: 'structured', label: chinese ? '结构化' : 'Structured' },
    { value: 'professional', label: chinese ? '专业表达' : 'Professional' },
    { value: 'custom', label: chinese ? '自定义' : 'Custom' },
  ]
  if (!options.some((option) => option.value === value)) {
    options.push({ value, label: chinese ? '已有自定义风格' : 'Saved style' })
  }
  return (
    <>
      {!browserPreview && <PersonalizationAutoSave />}
      <section
        aria-label={chinese ? '文字表达' : 'Writing preferences'}
        className="surface-muted mb-6 divide-y divide-border-thin px-5"
      >
        <SettingsRow
          title={chinese ? '润色' : 'Cleanup'}
          description={
            chinese
              ? '轻改保留原话，整理让表达更顺畅。'
              : 'Light cleanup preserves your wording. Organize improves readability.'
          }
        >
          <Select
            aria-label={chinese ? '润色' : 'Cleanup'}
            options={options}
            value={value}
            onChange={(next) => {
              if (next === 'custom') setRulesOpen(true)
              change(
                next === 'off'
                  ? { polish_enabled: false }
                  : { polish_enabled: true, polish_style: next as AppConfig['polish_style'] },
              )
            }}
          />
        </SettingsRow>
        <SettingsRow
          title={chinese ? '按场景调整' : 'Adapt to the app'}
          description={
            chinese
              ? '聊天、邮件等使用合适的表达方式。'
              : 'Use the appropriate presentation for chats, email and other apps.'
          }
        >
          <div className="flex justify-end">
            <Toggle
              checked={config.context_adaptation_enabled}
              disabled={!config.polish_enabled}
              ariaLabel={chinese ? '按场景调整' : 'Adapt to the app'}
              onChange={(enabled) => {
                change({ context_adaptation_enabled: enabled })
                onContextAdaptationChange?.(enabled)
              }}
            />
          </div>
        </SettingsRow>
        <button
          type="button"
          aria-expanded={rulesOpen}
          onClick={() => setRulesOpen(!rulesOpen)}
          className="flex min-h-14 w-full cursor-pointer items-center justify-between py-4 text-left text-[14px] text-text-primary hover:text-accent"
        >
          <span>
            {chinese ? '我的要求' : 'My instructions'}
            <span className="ml-2 text-[12px] text-text-tertiary">
              {chinese ? '可选' : 'Optional'}
            </span>
          </span>
          <ChevronDown size={15} className={rulesOpen ? 'rotate-180' : ''} />
        </button>
        {rulesOpen && (
          <div className="pb-4">
            <textarea
              aria-label={chinese ? '我的要求' : 'My instructions'}
              value={rules}
              disabled={!config.polish_enabled}
              maxLength={2000}
              rows={3}
              onChange={(event) =>
                change({
                  polish_custom_prompt: event.target.value,
                  personalization: {
                    ...config.personalization,
                    rules: '',
                  },
                })
              }
              placeholder={
                chinese
                  ? '例如：保留口语，不加客套话，技术术语用英文。'
                  : 'For example: keep a conversational tone, avoid pleasantries and preserve technical terms.'
              }
              className="field-control w-full resize-y"
            />
          </div>
        )}
      </section>
      <PersonalizationAdvanced config={config} onChange={change} />
    </>
  )
}

function PersonalizationAutoSave() {
  useAutoSaveConfig()
  return null
}
