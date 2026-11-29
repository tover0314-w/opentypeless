import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAppStore } from '../../stores/appStore'
import { useVoiceHotkeys } from '../../lib/hotkeyLabels'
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
  const { t, i18n } = useTranslation()
  const chinese = i18n.language.startsWith('zh')
  const [mode, setMode] = useState<'dictate' | 'translate' | 'ask'>('dictate')
  const practice = usePracticeSession({ mode })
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
        {chinese ? '说一句，试试看' : 'Try one sentence'}
      </h1>
      <p className="text-[14px] text-text-secondary">
        {chinese
          ? '按快捷键开始，说完在悬浮胶囊中点击 ✓。'
          : 'Use your shortcut to start. Finish with ✓ in the floating capsule.'}
      </p>
      <div>
        <Keycaps hotkey={hotkeys[mode] ?? ''} />
      </div>
      <p className="rounded-[10px] bg-fill-thin p-4 text-[16px] leading-7">
        {chinese
          ? '明天的会议改到三点，哦不对，是三点半。'
          : 'Move tomorrow’s meeting to three, actually three thirty.'}
      </p>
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
          {chinese
            ? '快捷键尚未注册成功。请返回权限页检查辅助功能与输入监控授权。'
            : 'Shortcut registration failed. Check Accessibility and Input Monitoring in the permissions step.'}
        </p>
      )}
    </div>
  )
}
