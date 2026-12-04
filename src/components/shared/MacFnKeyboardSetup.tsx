import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { openMacKeyboardSettings } from '../../lib/tauri'

export function MacFnKeyboardSetup() {
  const { t } = useTranslation()
  const [openFailed, setOpenFailed] = useState(false)

  return (
    <div className="rounded-[8px] border border-border-thin px-3 py-2 text-[13px] leading-5 text-text-secondary">
      <p>{t('onboarding.desktopPractice.fnSettingsHint')}</p>
      <button
        type="button"
        className="mt-1 text-accent hover:underline"
        onClick={() => {
          setOpenFailed(false)
          void openMacKeyboardSettings().catch(() => setOpenFailed(true))
        }}
      >
        {t('onboarding.desktopPractice.openKeyboardSettings')}
      </button>
      {openFailed && (
        <p role="alert" className="mt-1 text-error">
          {t('onboarding.desktopPractice.openKeyboardSettingsFailed')}
        </p>
      )}
    </div>
  )
}
