import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAppStore } from '../../stores/appStore'
import { useVoiceHotkeys } from '../../lib/hotkeyLabels'
import { TARGET_LANGUAGES } from '../../lib/constants'
import { Keycaps } from '../shared/Keycaps'
import { usePracticeSession } from './usePracticeSession'
import { usePracticeShortcut } from './usePracticeShortcut'
import { PracticeSurface } from './PracticeSurface'

export function DesktopPracticeStep({
  onCompleted,
  onSurfaceChange,
}: {
  onCompleted: (complete: boolean) => void
  onSurfaceChange: (surface: React.ReactNode) => void
}) {
  const { t } = useTranslation()
  const [mode, setMode] = useState<'dictate' | 'translate' | 'ask'>('dictate')
  const targetLanguage = useAppStore((state) => state.config.translation.active_target)
  const target = TARGET_LANGUAGES.find((language) => language.value === targetLanguage)
  const practice = usePracticeSession({
    mode,
    targetLanguage: mode === 'translate' ? targetLanguage : undefined,
  })
  const hotkeys = useVoiceHotkeys()
  const inputMode = useAppStore((state) => state.config.hotkey_mode)
  const phase = practice.snapshot?.phase
  const active = practice.starting || phase === 'preparing' || phase === 'recording'
  const complete = phase === 'complete'
  const pressed = useRef(false)
  const start = () => {
    onCompleted(false)
    void practice.start()
  }
  const shortcutStatus = usePracticeShortcut(
    mode,
    (down) => {
      if (down) {
        if (pressed.current) return
        pressed.current = true
        if (active) void practice.stop()
        else start()
      } else {
        pressed.current = false
        if (inputMode === 'hold') void practice.stop()
      }
    },
    () => {
      pressed.current = false
    },
    hotkeys[mode],
  )
  useEffect(() => {
    useAppStore.getState().setAudioVolume(practice.snapshot?.level ?? 0)
    return () => useAppStore.getState().setAudioVolume(0)
  }, [practice.snapshot?.level])
  useEffect(() => {
    onCompleted(complete)
  }, [complete, onCompleted])
  useEffect(() => {
    onSurfaceChange(
      <PracticeSurface
        mode={mode}
        example={0}
        text={practice.snapshot?.result ?? ''}
        complete={complete}
      />,
    )
    return () => onSurfaceChange(null)
  }, [mode, complete, practice.snapshot?.result, onSurfaceChange])
  useEffect(() => {
    const cancel = (event: KeyboardEvent) => {
      if (event.key === 'Escape') void practice.cancel()
    }
    window.addEventListener('keydown', cancel)
    return () => window.removeEventListener('keydown', cancel)
  }, [practice.cancel])
  return (
    <div className="flex h-full flex-col justify-center gap-4 pb-10">
      <h1 className="text-[30px] font-semibold leading-[38px]">
        {t('onboarding.desktopPractice.title')}
      </h1>
      <p className="text-[14px] text-text-secondary">
        {t('onboarding.desktopPractice.instructions')}
      </p>
      <div>
        <Keycaps hotkey={hotkeys[mode] ?? ''} />
      </div>
      <p className="rounded-[10px] bg-fill-thin p-4 text-[16px] leading-7">
        {t(
          mode === 'ask'
            ? 'onboarding.desktopPractice.askSentence'
            : mode === 'translate'
              ? 'onboarding.desktopPractice.translateSentence'
              : 'onboarding.desktopPractice.sentence',
        )}
      </p>
      {mode === 'translate' && (
        <p className="text-[13px] text-text-secondary">
          {t('capsule.translationTarget')}: <span>{target?.label ?? targetLanguage}</span>
        </p>
      )}
      <div className="flex gap-4 text-[13px]">
        {(['dictate', 'translate', 'ask'] as const)
          .filter((value) => value !== mode)
          .map((value) => (
            <button
              key={value}
              className="text-text-secondary hover:text-accent"
              onClick={() => {
                void practice.cancel()
                setMode(value)
                onCompleted(false)
              }}
            >
              {t(`home.modes.${value}.title`)}
            </button>
          ))}
      </div>
      {practice.failed && (
        <p role="alert" className="text-[13px] text-error">
          {t('microphoneDialog.previewError')}
        </p>
      )}
      {shortcutStatus === 'error' && (
        <p role="alert" className="text-[13px] text-error">
          {t('onboarding.desktopPractice.shortcutError')}
        </p>
      )}
    </div>
  )
}
