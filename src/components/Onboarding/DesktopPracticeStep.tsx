import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAppStore, type ShortcutBinding } from '../../stores/appStore'
import { useVoiceHotkeys } from '../../lib/hotkeyLabels'
import { TARGET_LANGUAGES } from '../../lib/constants'
import { isMacPlatform, needsMacAccessibility } from '../../lib/accessibility'
import { queueShortcutCaptureSave } from '../../hooks/useHotkeyCapture'
import { useVoiceShortcuts } from '../../hooks/useVoiceShortcuts'
import { Keycaps } from '../shared/Keycaps'
import { MacFnKeyboardSetup } from '../shared/MacFnKeyboardSetup'
import { ShortcutRecorderBox } from '../Settings/ShortcutKeycapInput'
import { enqueueConfigSave } from '../Settings/shared/useAutoSaveConfig'
import { useOnboardingAccessibility } from './useOnboardingAccessibility'
import { usePracticeSession } from './usePracticeSession'
import { usePracticeShortcut } from './usePracticeShortcut'
import { PracticeSurface } from './PracticeSurface'

type DesktopPracticeProps = {
  onCompleted: (complete: boolean) => void
  onSurfaceChange: (surface: React.ReactNode) => void
}

export function DesktopPracticeStep(props: DesktopPracticeProps) {
  const { t } = useTranslation()
  const { onCompleted } = props
  const required = useAppStore((state) => needsMacAccessibility(state.config))
  const { accessibilityTrusted, requesting, requestFailed, handleAccessibility } =
    useOnboardingAccessibility(required, { recoverShortcut: false })
  const canPractice = !required || (accessibilityTrusted === true && !requesting)

  useEffect(() => {
    if (required && accessibilityTrusted !== null) {
      useAppStore.getState().setAccessibilityTrusted(accessibilityTrusted)
    }
  }, [required, accessibilityTrusted])

  useEffect(() => {
    if (!canPractice) onCompleted(false)
  }, [canPractice, onCompleted])

  if (canPractice) return <DesktopPractice {...props} />

  return (
    <div className="flex h-full flex-col justify-center gap-4 pb-10">
      <h1 className="text-[30px] font-semibold leading-[38px]">
        {t('onboarding.desktopPractice.title')}
      </h1>
      <p role="status" className="text-[14px] text-text-secondary">
        {t(
          accessibilityTrusted === false
            ? 'settings.accessibilityRequired'
            : 'settings.diagnosticStatusChecking',
        )}
      </p>
      {accessibilityTrusted === false && (
        <button
          type="button"
          className="btn-primary w-fit rounded-full px-4 py-2 text-[13px] disabled:opacity-50"
          disabled={requesting}
          onClick={() => void handleAccessibility()}
        >
          {t('onboarding.done.grantPermission')}
        </button>
      )}
      {requestFailed && (
        <p role="alert" className="text-[13px] text-error">
          {t('common.saveFailed')}
        </p>
      )}
    </div>
  )
}

function DesktopPractice({ onCompleted, onSurfaceChange }: DesktopPracticeProps) {
  const { t } = useTranslation()
  const [mode, setMode] = useState<'dictate' | 'translate' | 'ask'>('dictate')
  const [retry, setRetry] = useState(0)
  const [editingShortcut, setEditingShortcut] = useState(false)
  const [switchingShortcut, setSwitchingShortcut] = useState(false)
  const [shortcutSaveFailed, setShortcutSaveFailed] = useState(false)
  const targetLanguage = useAppStore((state) => state.config.translation.active_target)
  const target = TARGET_LANGUAGES.find((language) => language.value === targetLanguage)
  const practice = usePracticeSession({
    mode,
    targetLanguage: mode === 'translate' ? targetLanguage : undefined,
  })
  const { cancel } = practice
  const hotkeys = useVoiceHotkeys()
  const shortcutOptions = useVoiceShortcuts()
  const shortcutRole = mode === 'dictate' ? 'dictation' : mode
  const inputMode = useAppStore((state) => state.config.hotkey_mode)
  const phase = practice.snapshot?.phase
  const active = practice.starting || phase === 'preparing' || phase === 'recording'
  const finishing = practice.stopping || phase === 'transcribing' || phase === 'polishing'
  const complete = phase === 'complete'
  const currentShortcut = hotkeys[mode] ?? ''
  const showFnHelp = isMacPlatform() && /(^|\+)\s*fn\s*(\+|$)/i.test(currentShortcut)
  const pressed = useRef(false)
  const start = () => {
    onCompleted(false)
    void practice.start()
  }
  const shortcutStatus = usePracticeShortcut(
    mode,
    (down) => {
      if (down) {
        if (pressed.current || finishing || switchingShortcut) return
        pressed.current = true
        if (active) void practice.stop()
        else start()
      } else {
        const held = pressed.current
        pressed.current = false
        if (held && inputMode === 'hold') void practice.stop()
      }
    },
    () => {
      pressed.current = false
    },
    currentShortcut,
    retry,
    !switchingShortcut && !editingShortcut,
  )
  const saveShortcut = (binding: ShortcutBinding) => {
    const previous = useAppStore.getState().config.hotkeys
    shortcutOptions.setPrimaryBinding(shortcutRole, binding)
    const draft = useAppStore.getState().config.hotkeys
    setSwitchingShortcut(true)
    setShortcutSaveFailed(false)
    setEditingShortcut(false)
    void queueShortcutCaptureSave(enqueueConfigSave)
      .then((saved) => {
        if (!saved) throw new Error('Shortcut configuration was not saved')
      })
      .catch(() => {
        if (useAppStore.getState().config.hotkeys === draft) {
          useAppStore.getState().updateConfig({ hotkeys: previous })
        }
        setShortcutSaveFailed(true)
      })
      .finally(() => setSwitchingShortcut(false))
  }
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
    const onEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') void cancel()
    }
    window.addEventListener('keydown', onEscape)
    return () => window.removeEventListener('keydown', onEscape)
  }, [cancel])
  return (
    <div className="flex h-full flex-col justify-center gap-4 pb-10">
      <h1 className="text-[30px] font-semibold leading-[38px]">
        {t('onboarding.desktopPractice.title')}
      </h1>
      <p className="text-[14px] text-text-secondary">
        {t('onboarding.desktopPractice.instructions')}
      </p>
      {showFnHelp && <MacFnKeyboardSetup />}
      <div className="flex flex-wrap items-center gap-3">
        <Keycaps hotkey={currentShortcut} />
        <button
          type="button"
          className="rounded-[8px] border border-border-thin px-3 py-1.5 text-[13px] text-text-primary hover:border-accent disabled:opacity-50"
          disabled={finishing || switchingShortcut || editingShortcut}
          onClick={() => (active ? void practice.stop() : start())}
        >
          {t(active ? 'practice.stop' : 'onboarding.desktopPractice.startWithButton')}
        </button>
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
                setEditingShortcut(false)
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
        <div className="flex flex-wrap items-center gap-2" role="alert">
          <span className="text-[13px] text-error">{t('settings.hotkeyRegistrationFailed')}</span>
          <button
            type="button"
            className="text-[13px] text-accent hover:underline"
            onClick={() => setRetry((current) => current + 1)}
          >
            {t('common.retry')}
          </button>
          <button
            type="button"
            disabled={active || finishing || switchingShortcut}
            className="text-[13px] text-accent hover:underline disabled:opacity-50"
            onClick={() => setEditingShortcut(true)}
          >
            {t('home.editShortcut')}
          </button>
        </div>
      )}
      {editingShortcut && (
        <ShortcutRecorderBox
          binding={shortcutOptions.bindings[shortcutRole][0] ?? null}
          otherBindings={[
            ...shortcutOptions.otherBindings(shortcutRole),
            ...shortcutOptions.bindings[shortcutRole].slice(1),
          ]}
          onCancel={() => setEditingShortcut(false)}
          onSave={saveShortcut}
        />
      )}
      {shortcutSaveFailed && (
        <p role="alert" className="text-[13px] text-error">
          {t('common.saveFailed')}
        </p>
      )}
    </div>
  )
}
